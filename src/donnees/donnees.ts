// Objet complet (même format que le localStorage du front), import et export.
// L'import fait un upsert dans une transaction : rien n'est supprimé, on peut le
// relancer sans risque (aucun doublon) ; en cas d'erreur, rien n'est écrit.
import { BadRequestException, Body, Controller, Get, Header, Injectable, Post } from '@nestjs/common'
import { DataSource, EntityManager } from 'typeorm'
import { ImportDto } from '../commun/dto'
import { Objet, saisieVersEntite } from '../commun/mappeurs'
import { Saisie } from '../entites'
import { ParametresService } from '../parametres/parametres'
import { AbonnementsService, CloturesService, ComptagesService, DepensesService, FarineService, InvendusService, LivraisonsService, ProduitsService, RepasService, VentesService, VersementsService, WaveService, DechargesService, SacsService, MatieresService, JournalService, MouvementsService, FacturesService } from '../ressources/services'
import { SaisiesService } from '../saisies/saisies'

export interface Compteurs {
  produits: number
  saisies: number
  jours: number
  abonnements: number
  depenses: number
  livraisons: number
  ventes: number
  comptages: number
  farine: number
  invendus: number
  clotures: number
  repas: number
  wave: number
  versements: number
  decharges: number
  sacs: number
  matieres: number
  journal: number
  mouvements: number
  factures: number
}

@Injectable()
export class DonneesService {
  constructor(
    private readonly ds: DataSource,
    private readonly parametres: ParametresService,
    private readonly produits: ProduitsService,
    private readonly saisies: SaisiesService,
    private readonly abonnements: AbonnementsService,
    private readonly depenses: DepensesService,
    private readonly livraisons: LivraisonsService,
    private readonly ventes: VentesService,
    private readonly comptages: ComptagesService,
    private readonly farine: FarineService,
    private readonly invendus: InvendusService,
    private readonly clotures: CloturesService,
    private readonly repas: RepasService,
    private readonly wave: WaveService,
    private readonly versements: VersementsService,
    private readonly sacs: SacsService,
    private readonly decharges: DechargesService,
    private readonly matieres: MatieresService,
    private readonly journal: JournalService,
    private readonly mouvements: MouvementsService,
    private readonly factures: FacturesService,
  ) {}

  async tout(): Promise<Objet> {
    const [parametres, produits, saisies, abonnements, depenses, livraisons, ventes, comptages, farine, invendus, clotures, repas, wave, versements, decharges, sacs, matieres, journal, mouvements, factures] = await Promise.all([
      this.parametres.lire(),
      this.produits.lister(),
      this.saisies.lister(),
      this.abonnements.lister(),
      this.depenses.lister(),
      this.livraisons.lister(),
      this.ventes.lister(),
      this.comptages.lister(),
      this.farine.lister(),
      this.invendus.lister(),
      this.clotures.lister(),
      this.repas.lister(),
      this.wave.lister(),
      this.versements.lister(),
      this.decharges.lister(),
      this.sacs.lister(),
      this.matieres.lister(),
      this.journal.lister(),
      this.mouvements.lister(),
      this.factures.lister(),
    ])
    return { parametres, produits, saisies, abonnements, depenses, livraisons, ventes, comptages, farine, invendus, clotures, repas, wave, versements, decharges, sacs, matieres, journal, mouvements, factures }
  }

  async compteurs(m?: EntityManager): Promise<Compteurs> {
    const repoSaisies = (m ?? this.ds.manager).getRepository(Saisie)
    const jours = await repoSaisies.createQueryBuilder('s').select('COUNT(DISTINCT s.date)', 'n').getRawOne<{ n: string }>()
    return {
      produits: await this.produits.compter(m),
      saisies: await repoSaisies.count(),
      jours: Number(jours?.n ?? 0),
      abonnements: await this.abonnements.compter(m),
      depenses: await this.depenses.compter(m),
      livraisons: await this.livraisons.compter(m),
      ventes: await this.ventes.compter(m),
      comptages: await this.comptages.compter(m),
      farine: await this.farine.compter(m),
      invendus: await this.invendus.compter(m),
      clotures: await this.clotures.compter(m),
      repas: await this.repas.compter(m),
      wave: await this.wave.compter(m),
      versements: await this.versements.compter(m),
      decharges: await this.decharges.compter(m),
      sacs: await this.sacs.compter(m),
      matieres: await this.matieres.compter(m),
      journal: await this.journal.compter(m),
      mouvements: await this.mouvements.compter(m),
      factures: await this.factures.compter(m),
    }
  }

  // Le serveur est « vide » tant qu'aucune donnée n'y a été envoyée
  async etat() {
    const compteurs = await this.compteurs()
    const parametres = await this.parametres.entite()
    // Une ligne de paramètres qui ne contient que le code PIN (créé à la première connexion) compte comme vide
    const parametresVides = !parametres || (parametres.nomBoulangerie === 'Ma Boulangerie' && !parametres.adresse && !parametres.telephone && !parametres.extra)
    const vide = parametresVides && Object.values(compteurs).every((n) => n === 0)
    const jours = await this.ds.getRepository(Saisie).createQueryBuilder('s').select('DISTINCT s.date', 'date').orderBy('date', 'DESC').limit(7).getRawMany<{ date: string }>()
    return { vide, compteurs, derniersJours: jours.map((j) => j.date) }
  }

  async importer(d: ImportDto) {
    if (!d || typeof d !== 'object') throw new BadRequestException('Données à importer manquantes')
    const recu = {
      produits: d.produits?.length ?? 0,
      saisies: Object.values(d.saisies ?? {}).reduce((t, j) => t + Object.keys(j ?? {}).length, 0),
      abonnements: d.abonnements?.length ?? 0,
      depenses: d.depenses?.length ?? 0,
      livraisons: d.livraisons?.length ?? 0,
      ventes: d.ventes?.length ?? 0,
      comptages: d.comptages?.length ?? 0,
      farine: d.farine?.length ?? 0,
      invendus: d.invendus?.length ?? 0,
      clotures: d.clotures?.length ?? 0,
      repas: d.repas?.length ?? 0,
      wave: d.wave?.length ?? 0,
      versements: d.versements?.length ?? 0,
      decharges: d.decharges?.length ?? 0,
      sacs: d.sacs?.length ?? 0,
      matieres: d.matieres?.length ?? 0,
      journal: d.journal?.length ?? 0,
      mouvements: d.mouvements?.length ?? 0,
      factures: d.factures?.length ?? 0,
    }
    try {
      await this.ds.transaction(async (m) => {
        if (d.parametres) await this.parametres.remplacer(d.parametres, m)
        for (const [i, p] of (d.produits ?? []).entries()) await this.produits.enregistrer(p, m, i)
        const saisies: Saisie[] = []
        for (const [date, parProduit] of Object.entries(d.saisies ?? {})) {
          for (const [produitId, s] of Object.entries(parProduit ?? {})) saisies.push(saisieVersEntite(date, produitId, s ?? {}))
        }
        if (saisies.length) await m.getRepository(Saisie).save(saisies, { chunk: 200 })
        for (const [i, a] of (d.abonnements ?? []).entries()) await this.abonnements.enregistrer(a, m, i)
        for (const [i, x] of (d.depenses ?? []).entries()) await this.depenses.enregistrer(x, m, i)
        for (const [i, l] of (d.livraisons ?? []).entries()) await this.livraisons.enregistrer(l, m, i)
        for (const [i, t] of (d.ventes ?? []).entries()) await this.ventes.enregistrer(t, m, i)
        for (const [i, c] of (d.comptages ?? []).entries()) await this.comptages.enregistrer(c, m, i)
        for (const [i, f] of (d.farine ?? []).entries()) await this.farine.enregistrer(f, m, i)
        for (const [i, x] of (d.invendus ?? []).entries()) await this.invendus.enregistrer(x, m, i)
        for (const [i, c] of (d.clotures ?? []).entries()) await this.clotures.enregistrer(c, m, i)
        for (const [i, x] of (d.repas ?? []).entries()) await this.repas.enregistrer(x, m, i)
        for (const [i, x] of (d.wave ?? []).entries()) await this.wave.enregistrer(x, m, i)
        for (const [i, x] of (d.versements ?? []).entries()) await this.versements.enregistrer(x, m, i)
        for (const [i, x] of (d.decharges ?? []).entries()) await this.decharges.enregistrer(x, m, i)
        for (const [i, x] of (d.sacs ?? []).entries()) await this.sacs.enregistrer(x, m, i)
        for (const [i, x] of (d.matieres ?? []).entries()) await this.matieres.enregistrer(x, m, i)
        for (const [i, x] of (d.journal ?? []).entries()) await this.journal.enregistrer(x, m, i)
        for (const [i, x] of (d.mouvements ?? []).entries()) await this.mouvements.enregistrer(x, m, i)
        for (const [i, x] of (d.factures ?? []).entries()) await this.factures.enregistrer(x, m, i)
      })
    } catch (e) {
      const message = e instanceof Error ? e.message : String(e)
      throw new BadRequestException(`Import annulé, aucune donnée n'a été modifiée : ${message}`)
    }
    return { ok: true, recu, enBase: await this.compteurs() }
  }
}

@Controller('donnees')
export class DonneesController {
  constructor(private readonly s: DonneesService) {}

  @Get() tout() { return this.s.tout() }

  @Get('etat') etat() { return this.s.etat() }

  @Get('export')
  @Header('Content-Type', 'application/json; charset=utf-8')
  @Header('Content-Disposition', 'attachment; filename="sauvegarde_boulangerie_serveur.json"')
  async exporter(): Promise<string> {
    return JSON.stringify(await this.s.tout(), null, 2)
  }

  @Post('import') importer(@Body() b: ImportDto) { return this.s.importer(b) }
}
