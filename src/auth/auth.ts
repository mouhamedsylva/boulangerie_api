// Connexion par code PIN, vérifiée par le serveur.
//
// - Le code PIN est enregistré haché (scrypt + sel) dans parametres.pinHash ; il n'est jamais renvoyé au front.
//   L'ancien format (SHA-256 calculé par le navigateur) est accepté une fois puis converti.
// - Après un bon code, le serveur remet un jeton signé (HMAC) valable DUREE_JETON.
//   La clé de signature dépend du hachage du PIN : changer le PIN déconnecte tous les appareils.
// - Toutes les routes de l'API exigent ce jeton (en-tête Authorization: Bearer …), sauf celles
//   marquées @Public (état, connexion, création du premier PIN, santé).
// - Essais limités : par adresse IP (blocage progressif) et au total (contre les essais en série).
import {
  Body, CanActivate, Controller, ExecutionContext, ForbiddenException, Get, HttpCode, HttpException,
  HttpStatus, Injectable, Post, Req, SetMetadata, UnauthorizedException,
} from '@nestjs/common'
import { Reflector } from '@nestjs/core'
import { createHash, createHmac, randomBytes, scryptSync, timingSafeEqual } from 'crypto'
import type { Request } from 'express'
import { DataSource } from 'typeorm'
import { Parametres } from '../entites'

const DUREE_JETON = 12 * 3600 * 1000 // 12 heures (le front oublie le jeton à la fermeture de l'onglet)
const FORMAT_PIN = /^\d{4,6}$/

// ---------- Décorateur : route accessible sans connexion ----------
const CLE_PUBLIC = 'routePublique'
export const Public = () => SetMetadata(CLE_PUBLIC, true)

// ---------- Hachage du PIN ----------
function hacherPin(pin: string): string {
  const sel = randomBytes(16).toString('hex')
  const h = scryptSync(pin, sel, 32).toString('hex')
  return `s1$${sel}$${h}`
}

function egalSur(a: string, b: string) {
  const x = Buffer.from(a)
  const y = Buffer.from(b)
  return x.length === y.length && timingSafeEqual(x, y)
}

// Ancien format : SHA-256("boulangerie:" + pin) calculé dans le navigateur
const ancienHash = (pin: string) => createHash('sha256').update(`boulangerie:${pin}`).digest('hex')

function pinCorrect(pin: string, stocke: string): boolean {
  if (stocke.startsWith('s1$')) {
    const [, sel, h] = stocke.split('$')
    return egalSur(scryptSync(pin, sel, 32).toString('hex'), h)
  }
  return egalSur(ancienHash(pin), stocke)
}

// ---------- Limitation des essais ----------
const ESSAIS_LIBRES = 5 // par adresse, avant blocage
const BLOCAGE_MIN = 60 * 1000 // 1 min, doublé à chaque nouvel échec, jusqu'à 1 h
const BLOCAGE_MAX = 3600 * 1000
const FENETRE_GLOBALE = 3600 * 1000
const ECHECS_GLOBAUX_MAX = 30 // échecs toutes adresses confondues par heure

type Suivi = { echecs: number; jusqua: number }

@Injectable()
export class AuthService {
  private readonly parIp = new Map<string, Suivi>()
  private echecsGlobaux: number[] = []

  constructor(private readonly ds: DataSource) {}

  private async parametres() {
    return this.ds.getRepository(Parametres).findOne({ where: { id: 1 } })
  }

  private cle(pinHash: string) {
    return createHash('sha256').update(`session:${pinHash}:${process.env.AUTH_SECRET || ''}`).digest()
  }

  private signer(corps: string, pinHash: string) {
    return createHmac('sha256', this.cle(pinHash)).update(corps).digest('base64url')
  }

  private creerJeton(pinHash: string) {
    const expire = Date.now() + DUREE_JETON
    const corps = Buffer.from(JSON.stringify({ exp: expire })).toString('base64url')
    return { jeton: `${corps}.${this.signer(corps, pinHash)}`, expire: new Date(expire).toISOString() }
  }

  // Jeton valide ? (signature avec le PIN actuel, non expiré)
  async jetonValide(jeton: string | undefined): Promise<boolean> {
    if (!jeton) return false
    const [corps, signature] = jeton.split('.')
    if (!corps || !signature) return false
    const p = await this.parametres()
    if (!p?.pinHash) return false
    if (!egalSur(this.signer(corps, p.pinHash), signature)) return false
    try {
      const { exp } = JSON.parse(Buffer.from(corps, 'base64url').toString())
      return typeof exp === 'number' && exp > Date.now()
    } catch {
      return false
    }
  }

  // Refuse l'essai si l'adresse ou l'ensemble des adresses a trop échoué
  private verifierBlocage(ip: string) {
    const maintenant = Date.now()
    this.echecsGlobaux = this.echecsGlobaux.filter((t) => t > maintenant - FENETRE_GLOBALE)
    const s = this.parIp.get(ip)
    const attente = Math.max(
      s && s.jusqua > maintenant ? s.jusqua - maintenant : 0,
      this.echecsGlobaux.length >= ECHECS_GLOBAUX_MAX ? this.echecsGlobaux[0] + FENETRE_GLOBALE - maintenant : 0,
    )
    if (attente > 0) {
      const minutes = Math.ceil(attente / 60000)
      throw new HttpException(
        { statusCode: 429, message: `Trop d’essais. Réessayez dans ${minutes} minute${minutes > 1 ? 's' : ''}.`, attente: Math.ceil(attente / 1000) },
        HttpStatus.TOO_MANY_REQUESTS,
      )
    }
  }

  private noterEchec(ip: string) {
    const maintenant = Date.now()
    this.echecsGlobaux.push(maintenant)
    const s = this.parIp.get(ip) || { echecs: 0, jusqua: 0 }
    s.echecs++
    if (s.echecs >= ESSAIS_LIBRES) {
      s.jusqua = maintenant + Math.min(BLOCAGE_MAX, BLOCAGE_MIN * 2 ** (s.echecs - ESSAIS_LIBRES))
    }
    this.parIp.set(ip, s)
    // Nettoyage (mémoire bornée)
    if (this.parIp.size > 5000) {
      for (const [k, v] of this.parIp) if (v.jusqua < maintenant) this.parIp.delete(k)
    }
  }

  // Vérifie le PIN (avec limitation des essais). Convertit l'ancien format.
  private async controler(pin: unknown, ip: string): Promise<string> {
    this.verifierBlocage(ip)
    const p = await this.parametres()
    if (!p?.pinHash) throw new ForbiddenException('Aucun code PIN défini')
    if (typeof pin !== 'string' || !FORMAT_PIN.test(pin) || !pinCorrect(pin, p.pinHash)) {
      this.noterEchec(ip)
      throw new UnauthorizedException('Code PIN incorrect')
    }
    this.parIp.delete(ip)
    if (!p.pinHash.startsWith('s1$')) {
      p.pinHash = hacherPin(pin)
      await this.ds.getRepository(Parametres).save(p)
    }
    return p.pinHash
  }

  async etat() {
    const p = await this.parametres()
    return { pinDefini: !!p?.pinHash }
  }

  async connexion(pin: unknown, ip: string) {
    return this.creerJeton(await this.controler(pin, ip))
  }

  async verifier(pin: unknown, ip: string) {
    await this.controler(pin, ip)
    return { ok: true }
  }

  // Premier code PIN : seulement s'il n'en existe aucun
  async creer(pin: unknown) {
    if (typeof pin !== 'string' || !FORMAT_PIN.test(pin)) throw new UnauthorizedException('Le code doit contenir 4 à 6 chiffres')
    return this.ds.transaction(async (m) => {
      const repo = m.getRepository(Parametres)
      const p = (await repo.findOne({ where: { id: 1 }, lock: { mode: 'pessimistic_write' } })) ||
        Object.assign(new Parametres(), { id: 1, nomBoulangerie: 'Ma Boulangerie', adresse: null, telephone: null, extra: null })
      if (p.pinHash) throw new ForbiddenException('Un code PIN existe déjà')
      p.pinHash = hacherPin(pin)
      await repo.save(p)
      return this.creerJeton(p.pinHash)
    })
  }

  // Changement du PIN : tous les autres appareils sont déconnectés
  async changer(ancien: unknown, nouveau: unknown, ip: string) {
    await this.controler(ancien, ip)
    if (typeof nouveau !== 'string' || !FORMAT_PIN.test(nouveau)) throw new HttpException('Le nouveau code doit contenir 4 à 6 chiffres', HttpStatus.BAD_REQUEST)
    const p = (await this.parametres())!
    p.pinHash = hacherPin(nouveau)
    await this.ds.getRepository(Parametres).save(p)
    return this.creerJeton(p.pinHash)
  }
}

const ipDe = (req: Request) => req.ip || req.socket.remoteAddress || 'inconnue'

@Controller('auth')
export class AuthController {
  constructor(private readonly s: AuthService) {}

  @Public() @Get('etat') etat() { return this.s.etat() }

  @Public() @Post('connexion') @HttpCode(200)
  connexion(@Body() b: { pin?: unknown }, @Req() req: Request) { return this.s.connexion(b?.pin, ipDe(req)) }

  @Public() @Post('creer') @HttpCode(200)
  creer(@Body() b: { pin?: unknown }) { return this.s.creer(b?.pin) }

  // Routes protégées : il faut déjà être connecté
  @Post('verifier') @HttpCode(200)
  verifier(@Body() b: { pin?: unknown }, @Req() req: Request) { return this.s.verifier(b?.pin, ipDe(req)) }

  @Post('pin') @HttpCode(200)
  changer(@Body() b: { ancien?: unknown; nouveau?: unknown }, @Req() req: Request) { return this.s.changer(b?.ancien, b?.nouveau, ipDe(req)) }
}

// ---------- Garde globale : toutes les routes exigent un jeton valide ----------
@Injectable()
export class GardeConnexion implements CanActivate {
  constructor(private readonly reflector: Reflector, private readonly auth: AuthService) {}

  async canActivate(ctx: ExecutionContext): Promise<boolean> {
    if (process.env.AUTH_DESACTIVEE === '1') return true
    if (this.reflector.getAllAndOverride<boolean>(CLE_PUBLIC, [ctx.getHandler(), ctx.getClass()])) return true
    const req = ctx.switchToHttp().getRequest<Request>()
    const entete = req.headers.authorization || ''
    const jeton = entete.startsWith('Bearer ') ? entete.slice(7) : undefined
    if (await this.auth.jetonValide(jeton)) return true
    throw new UnauthorizedException('Connexion requise')
  }
}
