// Services des collections identifiées par `id`
import { BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common'
import { DataSource, EntityManager } from 'typeorm'
import { CollectionService } from '../commun/collection.service'
import {
  dechargeVersEntite, dechargeVersFront, abonnementVersEntite, abonnementVersFront, clotureVersEntite, clotureVersFront, comptageVersEntite, comptageVersFront, depenseVersEntite, depenseVersFront, farineVersEntite, farineVersFront, invenduVersEntite, invenduVersFront, repasVersEntite, repasVersFront, waveVersEntite, waveVersFront, versementVersEntite, versementVersFront, sacVersEntite, sacVersFront, matiereVersEntite, matiereVersFront, journalVersEntite, journalVersFront, mouvementVersEntite, mouvementVersFront, factureVersEntite, factureVersFront,
  livraisonVersEntite, livraisonVersFront, Objet, produitVersEntite, produitVersFront, venteVersEntite, venteVersFront,
} from '../commun/mappeurs'
import { Abonnement, Cloture, Comptage, Decharge, Depense, Farine, Invendu, Livraison, LivraisonLigne, Produit, Repas, Vente, VenteLigne, Versement, Wave, SacInvendus, Matiere, EntreeJournal, MouvementStock, Facture, FacturePhoto } from '../entites'

@Injectable()
export class ProduitsService extends CollectionService<Produit> {
  constructor(ds: DataSource) {
    super(ds, { entite: Produit, alias: 'produit', libelle: 'Produit', versEntite: produitVersEntite, versFront: produitVersFront })
  }
}

@Injectable()
export class DepensesService extends CollectionService<Depense> {
  constructor(ds: DataSource) {
    super(ds, { entite: Depense, alias: 'depense', libelle: 'Dépense', versEntite: depenseVersEntite, versFront: depenseVersFront, avecDate: true })
  }

  // total = sommes PAYÉES (statut dans extra : 'a-acheter' = 0, 'partiel' = paye, sinon achetée = montant) ; prevu = sommes prévues
  async total(debut?: string, fin?: string) {
    const liste = await this.entites({ debut, fin })
    const paye = (d: Depense) => {
      const statut = d.extra?.statut
      if (statut === 'a-acheter') return 0
      if (statut === 'partiel') return Math.min(d.montant, Math.max(0, Number(d.extra?.paye) || 0))
      return d.montant
    }
    return {
      debut: debut ?? null,
      fin: fin ?? null,
      nombre: liste.length,
      total: liste.reduce((t, d) => t + paye(d), 0),
      prevu: liste.reduce((t, d) => t + d.montant, 0),
    }
  }
}

@Injectable()
export class AbonnementsService extends CollectionService<Abonnement> {
  constructor(ds: DataSource) {
    super(ds, { entite: Abonnement, alias: 'abonnement', libelle: 'Abonnement', versEntite: abonnementVersEntite, versFront: abonnementVersFront })
  }
}

const evenement = (action: string) => ({ le: new Date().toISOString(), action })
// Premier et dernier jour du mois AAAA-MM
const bornesMois = (prefixe: string) => {
  const [a, m] = prefixe.split('-').map(Number)
  const dernier = new Date(Date.UTC(a, m, 0)).getUTCDate()
  return { debut: `${prefixe}-01`, fin: `${prefixe}-${String(dernier).padStart(2, '0')}` }
}
const cleClient = (nom: string) => nom.trim().toLowerCase()
// Pains gardés par le client : quantité livrée − pains retournés (x.retour)
const qteNette = (x: Objet) => (x.quantite || 0) - Math.max(0, Math.min(Number(x.retour) || 0, x.quantite || 0))
const montantLivraison = (l: Objet) => (l.lignes || []).reduce((t: number, x: Objet) => t + qteNette(x) * x.prix, 0)
const estPayee = (l: Objet) => !!l.paye || montantLivraison(l) > 0
const quantiteLivraison = (l: Objet) => (l.lignes || []).reduce((t: number, x: Objet) => t + qteNette(x), 0)
const LIBELLES_STATUT: Record<string, string> = { 'a-livrer': 'Remise à livrer', livree: 'Livraison effectuée', annulee: 'Livraison annulée' }

@Injectable()
export class LivraisonsService extends CollectionService<Livraison> {
  constructor(ds: DataSource) {
    super(ds, {
      entite: Livraison, alias: 'livraison', libelle: 'Livraison', versEntite: livraisonVersEntite, versFront: livraisonVersFront,
      enfants: { entite: LivraisonLigne, cle: 'livraisonId' }, avecDate: true,
    })
  }

  // Filtre client : recherche sans tenir compte des majuscules
  async rechercher(filtre: { debut?: string; fin?: string; statut?: string; client?: string }) {
    const liste = await this.lister({ debut: filtre.debut, fin: filtre.fin, statut: filtre.statut })
    const q = filtre.client?.trim().toLowerCase()
    return q ? liste.filter((l) => l.client.toLowerCase().includes(q)) : liste
  }

  async changerStatut(id: string, statut: 'a-livrer' | 'livree' | 'annulee', motif?: string) {
    const l = await this.lire(id)
    const action = `${LIBELLES_STATUT[statut]}${statut === 'annulee' && motif?.trim() ? ` : ${motif.trim()}` : ''}`
    return this.enregistrer({ ...l, statut, historique: [...(l.historique || []), evenement(action)] })
  }

  // Relevés mensuels par client (même calcul que relevesMois du front)
  async releves(mois: string) {
    const prefixe = mois.slice(0, 7)
    const livraisons = await this.lister({ ...bornesMois(prefixe), statut: 'livree' })
    const parClient = new Map<string, Objet>()
    for (const l of livraisons) {
      const cle = cleClient(l.client)
      const r = parClient.get(cle) || { cle, client: l.client, telephone: '', lieu: '', livraisons: [], pains: 0, montant: 0, regle: 0 }
      r.livraisons.push(l)
      r.pains += quantiteLivraison(l)
      r.montant += montantLivraison(l)
      if (estPayee(l)) r.regle += montantLivraison(l)
      if (l.telephone) r.telephone = l.telephone
      if (l.lieu) r.lieu = l.lieu
      parClient.set(cle, r)
    }
    return [...parClient.values()]
      .map((r): Objet => ({
        ...r,
        livraisons: r.livraisons.sort((a: Objet, b: Objet) => a.date.localeCompare(b.date) || a.numero.localeCompare(b.numero)),
        reste: r.montant - r.regle,
        statut: r.regle === 0 ? 'a-encaisser' : r.regle === r.montant ? 'regle' : 'partiel',
      }))
      .sort((a, b) => b.reste - a.reste || a.client.localeCompare(b.client, 'fr'))
  }

  // Marque payées les livraisons non réglées d'un client pour le mois
  async encaisserReleve(mois: string, cle: string) {
    const prefixe = mois.slice(0, 7)
    const livraisons = await this.lister({ ...bornesMois(prefixe), statut: 'livree' })
    const visees = livraisons.filter((l) => !estPayee(l) && cleClient(l.client) === cle.trim().toLowerCase())
    if (!visees.length) throw new NotFoundException('Aucune livraison à encaisser pour ce client et ce mois')
    const total = visees.reduce((t, l) => t + montantLivraison(l), 0)
    await this.ds.transaction(async (m) => {
      for (const l of visees) {
        await this.enregistrer({ ...l, paye: true, historique: [...(l.historique || []), evenement(`Relevé du mois encaissé (${total} FCFA)`)] }, m)
      }
    })
    return { encaissees: visees.length, montant: total }
  }
}

@Injectable()
export class VentesService extends CollectionService<Vente> {
  constructor(ds: DataSource) {
    super(ds, {
      entite: Vente, alias: 'vente', libelle: 'Ticket', versEntite: venteVersEntite, versFront: venteVersFront,
      enfants: { entite: VenteLigne, cle: 'venteId' }, avecDate: true,
    })
  }

  async annuler(id: string) {
    const t = await this.lire(id)
    if (t.annule) return t
    return this.enregistrer({ ...t, annule: true })
  }
}

@Injectable()
export class ComptagesService extends CollectionService<Comptage> {
  constructor(ds: DataSource) {
    super(ds, { entite: Comptage, alias: 'comptage', libelle: 'Comptage', versEntite: comptageVersEntite, versFront: comptageVersFront, avecDate: true })
  }

  // Total en caisse : dernier comptage de chaque jour et de chaque activité (caisses séparées),
  // additionnés (comme totalEnCaisse du front). activite : limite à une caisse.
  async total(debut?: string, fin?: string, activite?: string) {
    const parJour = new Map<string, Objet>()
    for (const c of await this.lister({ debut, fin })) {
      if (activite && c.activite !== activite) continue
      const cle = `${c.date}|${c.activite}`
      const p = parJour.get(cle)
      if (!p || c.le > p.le) parJour.set(cle, c)
    }
    const derniers = [...parJour.values()].sort((a, b) => b.le.localeCompare(a.le))
    return { montant: derniers.reduce((t, c) => t + c.montant, 0), jours: new Set(derniers.map((c) => c.date)).size, dernier: derniers[0] ?? null, parJour: derniers }
  }
}

@Injectable()
export class FarineService extends CollectionService<Farine> {
  constructor(ds: DataSource) {
    super(ds, { entite: Farine, alias: 'farine', libelle: 'Farine du jour', versEntite: farineVersEntite, versFront: farineVersFront, avecDate: true })
  }

  // Kilos utilisés sur la période (par activité, ou les deux) + farine restante (stock commun)
  async total(debut?: string, fin?: string, activite?: string) {
    const liste = (await this.lister({ debut, fin })).sort((a, b) => a.date.localeCompare(b.date))
    const kgDe = (f: Record<string, any>): number | null => {
      if (activite === 'boulangerie') return f.kg ?? null
      if (activite === 'patisserie') return f.kgPatisserie ?? null
      return f.kg == null && f.kgPatisserie == null ? null : (f.kg ?? 0) + (f.kgPatisserie ?? 0)
    }
    const utilises = liste.filter((f) => kgDe(f) != null)
    const kg = Math.round(utilises.reduce((t, f) => t + (kgDe(f) as number), 0) * 100) / 100
    const dernierStock = [...liste].reverse().find((f) => f.restant != null)
    return {
      debut: debut ?? null,
      fin: fin ?? null,
      kg,
      jours: utilises.length,
      restant: dernierStock?.restant ?? null,
      dateRestant: dernierStock?.date ?? null,
      parJour: liste,
    }
  }
}

@Injectable()
export class InvendusService extends CollectionService<Invendu> {
  constructor(ds: DataSource) {
    super(ds, { entite: Invendu, alias: 'invendu', libelle: 'Invendus', versEntite: invenduVersEntite, versFront: invenduVersFront, avecDate: true })
  }

  // Totaux des invendus de la période (jour de fabrication)
  async total(debut?: string, fin?: string) {
    const liste = await this.lister({ debut, fin })
    const t = { jete: 0, donne: 0, revendu: 0, transforme: 0 }
    for (const x of liste) for (const k of Object.keys(t) as (keyof typeof t)[]) t[k] += x[k] || 0
    return { debut: debut ?? null, fin: fin ?? null, ...t, parJour: liste }
  }
}

@Injectable()
export class CloturesService extends CollectionService<Cloture> {
  constructor(ds: DataSource) {
    super(ds, { entite: Cloture, alias: 'cloture', libelle: 'Clôture', versEntite: clotureVersEntite, versFront: clotureVersFront, avecDate: true })
  }
}

@Injectable()
export class RepasService extends CollectionService<Repas> {
  constructor(ds: DataSource) {
    super(ds, { entite: Repas, alias: 'repas', libelle: 'Repas du personnel', versEntite: repasVersEntite, versFront: repasVersFront, avecDate: true })
  }

  // Sommes prises pour les repas du personnel sur la période
  async total(debut?: string, fin?: string) {
    const liste = await this.lister({ debut, fin })
    const petitDejeuner = liste.reduce((t, x) => t + (x.petitDejeuner || 0), 0)
    const dejeuner = liste.reduce((t, x) => t + (x.dejeuner || 0), 0)
    return { debut: debut ?? null, fin: fin ?? null, petitDejeuner, dejeuner, total: petitDejeuner + dejeuner, jours: liste.length, parJour: liste }
  }
}

@Injectable()
export class WaveService extends CollectionService<Wave> {
  constructor(ds: DataSource) {
    super(ds, { entite: Wave, alias: 'wave', libelle: 'Paiements Wave', versEntite: waveVersEntite, versFront: waveVersFront, avecDate: true })
  }

  // Total reçu par Wave sur la période
  async total(debut?: string, fin?: string) {
    const liste = await this.lister({ debut, fin })
    return { debut: debut ?? null, fin: fin ?? null, total: liste.reduce((t, x) => t + (x.montant || 0), 0), jours: liste.length, parJour: liste }
  }
}

@Injectable()
export class VersementsService extends CollectionService<Versement> {
  constructor(ds: DataSource) {
    super(ds, { entite: Versement, alias: 'versement', libelle: 'Versement du propriétaire', versEntite: versementVersEntite, versFront: versementVersFront, avecDate: true })
  }

  // Total versé dans la caisse sur la période
  async total(debut?: string, fin?: string) {
    const liste = await this.lister({ debut, fin })
    return { debut: debut ?? null, fin: fin ?? null, total: liste.reduce((t, x) => t + (x.montant || 0), 0), jours: liste.length, parJour: liste }
  }
}

@Injectable()
export class DechargesService extends CollectionService<Decharge> {
  constructor(ds: DataSource) {
    super(ds, { entite: Decharge, alias: 'decharge', libelle: 'Décharge', versEntite: dechargeVersEntite, versFront: dechargeVersFront, avecDate: true })
  }
}

@Injectable()
export class SacsService extends CollectionService<SacInvendus> {
  constructor(ds: DataSource) {
    super(ds, { entite: SacInvendus, alias: 'sac', libelle: 'Sacs d’invendus', versEntite: sacVersEntite, versFront: sacVersFront, avecDate: true })
  }
}

@Injectable()
export class MatieresService extends CollectionService<Matiere> {
  constructor(ds: DataSource) {
    super(ds, { entite: Matiere, alias: 'matiere', libelle: 'Matière première', versEntite: matiereVersEntite, versFront: matiereVersFront })
  }
}

// Journal : on ajoute des entrées, on ne les modifie ni ne les supprime jamais
@Injectable()
export class JournalService extends CollectionService<EntreeJournal> {
  constructor(ds: DataSource) {
    super(ds, { entite: EntreeJournal, alias: 'journal', libelle: 'Entrée du journal', versEntite: journalVersEntite, versFront: journalVersFront, avecDate: true })
  }

  // Une entrée existante est renvoyée telle quelle (renvoi d'un envoi déjà reçu, import répété)
  async enregistrer(f: Objet, m?: EntityManager, rangImpose?: number): Promise<Objet> {
    const existant = f.id ? await this.trouver(String(f.id), m) : null
    if (existant) return this.def.versFront(existant)
    return super.enregistrer(f, m, rangImpose)
  }

  async supprimer(): Promise<{ supprime: string }> {
    throw new ForbiddenException('Le journal des modifications ne peut pas être effacé')
  }
}

@Injectable()
export class MouvementsService extends CollectionService<MouvementStock> {
  constructor(ds: DataSource) {
    super(ds, { entite: MouvementStock, alias: 'mouvement', libelle: 'Mouvement de stock', versEntite: mouvementVersEntite, versFront: mouvementVersFront, avecDate: true })
  }
}

// Taille maximale d'une photo (le téléphone la réduit avant l'envoi : environ 0,4 Mo)
const PHOTO_MAX = 3 * 1024 * 1024

@Injectable()
export class FacturesService extends CollectionService<Facture> {
  constructor(ds: DataSource) {
    super(ds, { entite: Facture, alias: 'facture', libelle: 'Facture', versEntite: factureVersEntite, versFront: factureVersFront, avecDate: true })
  }

  // La photo est envoyée avant la fiche. Un renvoi de la même photo ne crée pas de doublon.
  // Supprimer une facture ne supprime pas ses photos : restaurer une sauvegarde les retrouve.
  async ajouterPhoto(factureId: string, id: string, image: string): Promise<Objet> {
    const m = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/]+=*)$/.exec(image)
    if (!m) throw new BadRequestException('Photo invalide : envoyez une image JPG, PNG ou WebP')
    const contenu = Buffer.from(m[2], 'base64')
    if (contenu.length > PHOTO_MAX) throw new BadRequestException('Photo trop lourde (3 Mo au plus)')
    const repo = this.ds.getRepository(FacturePhoto)
    const existante = await repo.findOne({ where: { id }, select: { id: true, factureId: true, taille: true, le: true } })
    if (existante) {
      if (existante.factureId !== factureId) throw new ConflictException('Cette photo appartient à une autre facture')
      return { id, le: existante.le, taille: existante.taille }
    }
    const le = new Date().toISOString()
    await repo.insert({ id, factureId, type: m[1], taille: contenu.length, le, contenu })
    return { id, le, taille: contenu.length }
  }

  async lirePhoto(factureId: string, id: string): Promise<Objet> {
    const p = await this.ds.getRepository(FacturePhoto).findOne({ where: { id, factureId } })
    if (!p) throw new NotFoundException('Photo introuvable')
    return { id: p.id, le: p.le, taille: p.taille, image: `data:${p.type};base64,${p.contenu.toString('base64')}` }
  }
}

export const SERVICES_COLLECTIONS = [ProduitsService, DepensesService, AbonnementsService, LivraisonsService, VentesService, ComptagesService, FarineService, InvendusService, CloturesService, RepasService, WaveService, VersementsService, DechargesService, SacsService, MatieresService, JournalService, MouvementsService, FacturesService]
