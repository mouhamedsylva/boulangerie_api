// Conversion entre le format du front (objets du localStorage) et les entités MySQL.
// Règle : tout champ inconnu du front est rangé dans `extra` et restitué tel quel.
import { BadRequestException } from '@nestjs/common'
import { Abonnement, Cloture, Comptage, Decharge, Depense, Farine, Invendu, Livraison, LivraisonLigne, Parametres, Produit, Repas, Saisie, Vente, VenteLigne, Versement, Wave, SacInvendus, Matiere, EntreeJournal, MouvementStock, Facture } from '../entites'

export type Objet = Record<string, any>

const DATE = /^\d{4}-\d{2}-\d{2}$/

export function verifierDate(v: unknown, champ = 'date'): string {
  if (typeof v !== 'string' || !DATE.test(v)) throw new BadRequestException(`Le champ « ${champ} » doit être une date AAAA-MM-JJ`)
  return v
}

// Sépare les champs connus du reste (rangé dans extra)
function extraDe(f: Objet, cles: readonly string[]): Record<string, unknown> | null {
  const extra: Objet = {}
  for (const [k, v] of Object.entries(f)) if (!cles.includes(k) && v !== undefined) extra[k] = v
  return Object.keys(extra).length ? extra : null
}

// Supprime les null (le front utilise l'absence de clé) puis remet extra
function nettoyer(o: Objet, extra: Record<string, unknown> | null): Objet {
  const r: Objet = {}
  for (const [k, v] of Object.entries(o)) if (v !== null && v !== undefined) r[k] = v
  return extra ? { ...extra, ...r } : r
}

const ent = (v: unknown, def = 0) => {
  if (v === null || v === undefined || v === '') return def
  const n = Number(v)
  if (!Number.isFinite(n)) throw new BadRequestException(`Valeur numérique invalide : ${String(v)}`)
  return Math.round(n)
}
const entNull = (v: unknown) => (v === null || v === undefined || v === '' ? null : ent(v))
const texte = (v: unknown) => (v === null || v === undefined ? null : String(v))
const bool = (v: unknown, def = false) => (v === undefined || v === null ? def : Boolean(v))

// ---------- Paramètres ----------
const CLES_PARAM = ['nomBoulangerie', 'adresse', 'telephone', 'pinHash'] as const
// pinHash n'est jamais repris du front (voir auth/auth.ts) : le service conserve celui de la base
export function parametresVersEntite(f: Objet): Parametres {
  return Object.assign(new Parametres(), {
    id: 1,
    nomBoulangerie: texte(f.nomBoulangerie) || 'Ma Boulangerie',
    adresse: texte(f.adresse),
    telephone: texte(f.telephone),
    extra: extraDe(f, CLES_PARAM),
  })
}
export function parametresVersFront(e: Parametres | null): Objet {
  if (!e) return { nomBoulangerie: 'Ma Boulangerie' }
  const r = nettoyer({ nomBoulangerie: e.nomBoulangerie, adresse: e.adresse, telephone: e.telephone }, e.extra)
  return r
}

// ---------- Produits ----------
const activiteDe = (v: unknown) => (v === 'patisserie' ? 'patisserie' : 'boulangerie')
const CLES_PRODUIT = ['id', 'nom', 'prix', 'actif', 'categorie', 'image', 'activite'] as const
export function produitVersEntite(f: Objet, rang = 0): Produit {
  if (!f.nom) throw new BadRequestException('Le produit doit avoir un nom')
  return Object.assign(new Produit(), {
    id: String(f.id),
    rang,
    nom: String(f.nom),
    prix: ent(f.prix),
    actif: bool(f.actif, true),
    categorie: texte(f.categorie),
    // undefined = image automatique -> null ; '' = aucune image
    image: f.image === undefined ? null : texte(f.image),
    activite: activiteDe(f.activite),
    extra: extraDe(f, CLES_PRODUIT),
  })
}
export function produitVersFront(e: Produit): Objet {
  return nettoyer({ id: e.id, nom: e.nom, prix: e.prix, actif: e.actif, categorie: e.categorie, image: e.image, activite: activiteDe(e.activite) }, e.extra)
}

// ---------- Saisies ----------
const CLES_SAISIE = ['fabrique', 'vendu', 'prixVente'] as const
export function saisieVersEntite(date: string, produitId: string, f: Objet): Saisie {
  return Object.assign(new Saisie(), {
    date: verifierDate(date),
    produitId: String(produitId),
    fabrique: entNull(f.fabrique),
    vendu: entNull(f.vendu),
    prixVente: entNull(f.prixVente),
    extra: extraDe(f, CLES_SAISIE),
  })
}
export function saisieVersFront(e: Saisie): Objet {
  return nettoyer({ fabrique: e.fabrique, vendu: e.vendu, prixVente: e.prixVente }, e.extra)
}
// Liste -> { [date]: { [produitId]: saisie } }
export function saisiesVersFront(liste: Saisie[]): Record<string, Record<string, Objet>> {
  const r: Record<string, Record<string, Objet>> = {}
  for (const s of liste) (r[s.date] ||= {})[s.produitId] = saisieVersFront(s)
  return r
}

// ---------- Dépenses ----------
const CLES_DEPENSE = ['id', 'date', 'article', 'quantite', 'montant'] as const
export function depenseVersEntite(f: Objet, rang = 0): Depense {
  if (!f.article) throw new BadRequestException('La dépense doit avoir un article')
  return Object.assign(new Depense(), {
    id: String(f.id),
    rang,
    date: verifierDate(f.date),
    article: String(f.article),
    quantite: texte(f.quantite),
    montant: ent(f.montant),
    extra: extraDe(f, CLES_DEPENSE),
  })
}
export function depenseVersFront(e: Depense): Objet {
  return nettoyer({ id: e.id, date: e.date, article: e.article, quantite: e.quantite, montant: e.montant }, e.extra)
}

// ---------- Abonnements ----------
const CLES_ABO = ['id', 'nom', 'montant', 'duree', 'unite', 'debut', 'fin', 'renouvellements', 'archive'] as const
export function abonnementVersEntite(f: Objet, rang = 0): Abonnement {
  if (!f.nom) throw new BadRequestException("L'abonnement doit avoir un nom")
  return Object.assign(new Abonnement(), {
    id: String(f.id),
    rang,
    nom: String(f.nom),
    montant: ent(f.montant),
    duree: ent(f.duree, 1),
    unite: texte(f.unite) || 'mois',
    debut: verifierDate(f.debut, 'debut'),
    fin: verifierDate(f.fin, 'fin'),
    renouvellements: ent(f.renouvellements),
    archive: bool(f.archive),
    extra: extraDe(f, CLES_ABO),
  })
}
export function abonnementVersFront(e: Abonnement): Objet {
  return nettoyer(
    { id: e.id, nom: e.nom, montant: e.montant, duree: e.duree, unite: e.unite, debut: e.debut, fin: e.fin, renouvellements: e.renouvellements, archive: e.archive },
    e.extra,
  )
}

// ---------- Lignes (livraisons et tickets) ----------
const CLES_LIGNE = ['produitId', 'nom', 'quantite', 'prix'] as const
function ligneVersEntite<L extends LivraisonLigne | VenteLigne>(l: L, f: Objet, rang: number): L {
  return Object.assign(l, {
    rang,
    produitId: String(f.produitId ?? ''),
    nom: String(f.nom ?? ''),
    quantite: ent(f.quantite),
    prix: ent(f.prix),
    extra: extraDe(f, CLES_LIGNE),
  })
}
function ligneVersFront(l: LivraisonLigne | VenteLigne): Objet {
  return nettoyer({ produitId: l.produitId, nom: l.nom, quantite: l.quantite, prix: l.prix }, l.extra)
}
const trierLignes = <T extends { rang: number }>(l: T[] = []) => [...l].sort((a, b) => a.rang - b.rang)

// ---------- Livraisons ----------
const CLES_LIV = ['id', 'numero', 'date', 'heure', 'client', 'telephone', 'lieu', 'livreur', 'note', 'lignes', 'statut', 'paye', 'historique'] as const
const STATUTS = ['a-livrer', 'livree', 'annulee']
export function livraisonVersEntite(f: Objet, rang = 0): Livraison {
  if (!f.client) throw new BadRequestException('La livraison doit avoir un client')
  if (!f.numero) throw new BadRequestException('La livraison doit avoir un numéro')
  const statut = f.statut ?? 'a-livrer'
  if (!STATUTS.includes(statut)) throw new BadRequestException(`Statut de livraison invalide : ${statut}`)
  const e = Object.assign(new Livraison(), {
    id: String(f.id),
    rang,
    numero: String(f.numero),
    date: verifierDate(f.date),
    heure: texte(f.heure),
    client: String(f.client),
    telephone: texte(f.telephone),
    lieu: texte(f.lieu),
    livreur: texte(f.livreur),
    note: texte(f.note),
    statut,
    paye: bool(f.paye),
    historique: Array.isArray(f.historique) ? f.historique : [],
    extra: extraDe(f, CLES_LIV),
  })
  e.lignes = (Array.isArray(f.lignes) ? f.lignes : []).map((l: Objet, i: number) => {
    const x = ligneVersEntite(new LivraisonLigne(), l, i)
    x.livraisonId = e.id
    return x
  })
  return e
}
export function livraisonVersFront(e: Livraison): Objet {
  return nettoyer(
    {
      id: e.id, numero: e.numero, date: e.date, heure: e.heure, client: e.client, telephone: e.telephone, lieu: e.lieu,
      livreur: e.livreur, note: e.note, lignes: trierLignes(e.lignes).map(ligneVersFront), statut: e.statut, paye: e.paye,
      historique: e.historique || [],
    },
    e.extra,
  )
}

// ---------- Ventes (tickets) ----------
const CLES_VENTE = ['id', 'numero', 'date', 'le', 'lignes', 'total', 'mode', 'recu', 'annule'] as const
const MODES = ['especes', 'wave', 'orange-money']
export function venteVersEntite(f: Objet, rang = 0): Vente {
  if (!f.numero) throw new BadRequestException('Le ticket doit avoir un numéro')
  const mode = f.mode ?? 'especes'
  if (!MODES.includes(mode)) throw new BadRequestException(`Mode de paiement invalide : ${mode}`)
  const e = Object.assign(new Vente(), {
    id: String(f.id),
    rang,
    numero: String(f.numero),
    date: verifierDate(f.date),
    le: texte(f.le) || new Date().toISOString(),
    total: ent(f.total),
    mode,
    recu: entNull(f.recu),
    annule: bool(f.annule),
    extra: extraDe(f, CLES_VENTE),
  })
  e.lignes = (Array.isArray(f.lignes) ? f.lignes : []).map((l: Objet, i: number) => {
    const x = ligneVersEntite(new VenteLigne(), l, i)
    x.venteId = e.id
    return x
  })
  return e
}
export function venteVersFront(e: Vente): Objet {
  const r = nettoyer(
    { id: e.id, numero: e.numero, date: e.date, le: e.le, lignes: trierLignes(e.lignes).map(ligneVersFront), total: e.total, mode: e.mode, annule: e.annule },
    e.extra,
  )
  r.recu = e.recu ?? null
  return r
}

// ---------- Farine du jour : utilisée (kg) et restante (restant), en kilos ----------
// kg = boulangerie, kgPatisserie = pâtisserie, restant = stock commun
const CLES_FARINE = ['id', 'date', 'kg', 'kgPatisserie', 'restant'] as const
function kilosOuNull(v: unknown, champ: string): number | null {
  if (v === null || v === undefined || v === '') return null
  const n = Number(v)
  if (!Number.isFinite(n) || n < 0) throw new BadRequestException(`Quantité de farine invalide (${champ}) : ${String(v)}`)
  return Math.round(n * 100) / 100
}
export function farineVersEntite(f: Objet, rang = 0): Farine {
  const date = verifierDate(f.date ?? f.id)
  const kg = kilosOuNull(f.kg, 'utilisée')
  const kgPatisserie = kilosOuNull(f.kgPatisserie, 'utilisée pâtisserie')
  const restant = kilosOuNull(f.restant, 'restante')
  if (kg === null && kgPatisserie === null && restant === null) throw new BadRequestException('Indiquez la farine utilisée ou la farine restante')
  return Object.assign(new Farine(), {
    id: String(f.id ?? date),
    rang,
    date,
    kg,
    kgPatisserie,
    restant,
    extra: extraDe(f, CLES_FARINE),
  })
}
export function farineVersFront(e: Farine): Objet {
  return nettoyer({ id: e.id, date: e.date, kg: e.kg, kgPatisserie: e.kgPatisserie, restant: e.restant }, e.extra)
}

// ---------- Comptages de caisse ----------
const CLES_COMPTAGE = ['id', 'date', 'le', 'montant', 'note', 'activite'] as const
export function comptageVersEntite(f: Objet, rang = 0): Comptage {
  return Object.assign(new Comptage(), {
    id: String(f.id),
    rang,
    date: verifierDate(f.date),
    le: texte(f.le) || new Date().toISOString(),
    montant: ent(f.montant),
    note: texte(f.note) ?? '',
    activite: activiteDe(f.activite),
    extra: extraDe(f, CLES_COMPTAGE),
  })
}
export function comptageVersFront(e: Comptage): Objet {
  const r = nettoyer({ id: e.id, date: e.date, le: e.le, montant: e.montant, activite: activiteDe(e.activite) }, e.extra)
  r.note = e.note ?? ''
  return r
}

// ---------- Invendus : ce que deviennent les pains restants (id = date_produitId) ----------
const CLES_INVENDU = ['id', 'date', 'produitId', 'jete', 'donne', 'revendu', 'transforme', 'prixRevente'] as const
const quantite = (v: unknown, champ: string) => {
  const n = ent(v)
  if (n < 0) throw new BadRequestException(`Quantité d'invendus invalide (${champ}) : ${String(v)}`)
  return n
}
export function invenduVersEntite(f: Objet, rang = 0): Invendu {
  const date = verifierDate(f.date)
  if (typeof f.produitId !== 'string' || !f.produitId) throw new BadRequestException('Le produit des invendus est obligatoire')
  const prixRevente = entNull(f.prixRevente)
  if (prixRevente !== null && prixRevente < 0) throw new BadRequestException('Le prix de revente ne peut pas être négatif')
  return Object.assign(new Invendu(), {
    id: String(f.id ?? `${date}_${f.produitId}`),
    rang,
    date,
    produitId: f.produitId,
    jete: quantite(f.jete, 'jetés'),
    donne: quantite(f.donne, 'donnés'),
    revendu: quantite(f.revendu, 'revendus'),
    transforme: quantite(f.transforme, 'transformés'),
    prixRevente,
    extra: extraDe(f, CLES_INVENDU),
  })
}
export function invenduVersFront(e: Invendu): Objet {
  return nettoyer(
    { id: e.id, date: e.date, produitId: e.produitId, jete: e.jete, donne: e.donne, revendu: e.revendu, transforme: e.transforme, prixRevente: e.prixRevente },
    e.extra,
  )
}

// ---------- Clôtures de journée (id = date) ----------
const CLES_CLOTURE = ['id', 'date', 'le', 'recap', 'note'] as const
export function clotureVersEntite(f: Objet, rang = 0): Cloture {
  const date = verifierDate(f.date ?? f.id)
  return Object.assign(new Cloture(), {
    id: String(f.id ?? date),
    rang,
    date,
    le: texte(f.le) || new Date().toISOString(),
    recap: f.recap && typeof f.recap === 'object' ? f.recap : null,
    note: texte(f.note),
    extra: extraDe(f, CLES_CLOTURE),
  })
}
export function clotureVersFront(e: Cloture): Objet {
  return nettoyer({ id: e.id, date: e.date, le: e.le, recap: e.recap, note: e.note }, e.extra)
}

// ---------- Repas du personnel (id = date) : FCFA, null = non saisi ----------
const CLES_REPAS = ['id', 'date', 'petitDejeuner', 'dejeuner'] as const
function sommeOuNull(v: unknown, champ: string): number | null {
  const n = entNull(v)
  if (n !== null && n < 0) throw new BadRequestException(`Somme invalide (${champ}) : ${String(v)}`)
  return n
}
export function repasVersEntite(f: Objet, rang = 0): Repas {
  const date = verifierDate(f.date ?? f.id)
  const petitDejeuner = sommeOuNull(f.petitDejeuner, 'petit-déjeuner')
  const dejeuner = sommeOuNull(f.dejeuner, 'déjeuner')
  if (petitDejeuner === null && dejeuner === null) throw new BadRequestException('Indiquez la somme du petit-déjeuner ou du déjeuner')
  return Object.assign(new Repas(), { id: String(f.id ?? date), rang, date, petitDejeuner, dejeuner, extra: extraDe(f, CLES_REPAS) })
}
export function repasVersFront(e: Repas): Objet {
  return nettoyer({ id: e.id, date: e.date, petitDejeuner: e.petitDejeuner, dejeuner: e.dejeuner }, e.extra)
}

// ---------- Wave (id = date) : total FCFA reçu dans la journée ----------
const CLES_WAVE = ['id', 'date', 'montant'] as const
export function waveVersEntite(f: Objet, rang = 0): Wave {
  const date = verifierDate(f.date ?? f.id)
  const montant = sommeOuNull(f.montant, 'Wave')
  if (montant === null) throw new BadRequestException('Indiquez le montant reçu par Wave')
  return Object.assign(new Wave(), { id: String(f.id ?? date), rang, date, montant, extra: extraDe(f, CLES_WAVE) })
}
export function waveVersFront(e: Wave): Objet {
  return nettoyer({ id: e.id, date: e.date, montant: e.montant }, e.extra)
}

// ---------- Versements du propriétaire (id = date) : FCFA mis dans la caisse ----------
const CLES_VERSEMENT = ['id', 'date', 'montant'] as const
export function versementVersEntite(f: Objet, rang = 0): Versement {
  const date = verifierDate(f.date ?? f.id)
  const montant = sommeOuNull(f.montant, 'versement')
  if (montant === null) throw new BadRequestException('Indiquez la somme versée par le propriétaire')
  return Object.assign(new Versement(), { id: String(f.id ?? date), rang, date, montant, extra: extraDe(f, CLES_VERSEMENT) })
}
export function versementVersFront(e: Versement): Objet {
  return nettoyer({ id: e.id, date: e.date, montant: e.montant }, e.extra)
}

// ---------- Sacs de pains invendus vendus (id = date) : suivi à part ----------
const CLES_SAC = ['id', 'date', 'sacs', 'prix'] as const
export function sacVersEntite(f: Objet, rang = 0): SacInvendus {
  const date = verifierDate(f.date ?? f.id)
  const sacs = ent(f.sacs)
  const prix = ent(f.prix)
  if (sacs < 0 || prix < 0) throw new BadRequestException('Nombre de sacs et prix doivent être positifs')
  return Object.assign(new SacInvendus(), { id: String(f.id ?? date), rang, date, sacs, prix, extra: extraDe(f, CLES_SAC) })
}
export function sacVersFront(e: SacInvendus): Objet {
  return nettoyer({ id: e.id, date: e.date, sacs: e.sacs, prix: e.prix }, e.extra)
}

// ---------- Décharges : sommes remises au propriétaire ----------
const CLES_DECHARGE = ['id', 'numero', 'debut', 'fin', 'date', 'total', 'montant', 'reste', 'signature'] as const
export function dechargeVersEntite(f: Objet, rang = 0): Decharge {
  const debut = verifierDate(f.debut, 'debut')
  const fin = verifierDate(f.fin, 'fin')
  if (fin < debut) throw new BadRequestException('La fin de la période est avant son début')
  const total = sommeOuNull(f.total, 'somme totale')
  const montant = sommeOuNull(f.montant, 'somme remise')
  if (total === null || montant === null) throw new BadRequestException('Indiquez la somme totale et la somme remise')
  const signature = texte(f.signature)
  if (signature && !/^data:image\/(png|jpeg|webp);base64,/.test(signature)) throw new BadRequestException('Signature : image invalide')
  return Object.assign(new Decharge(), {
    id: String(f.id),
    rang,
    numero: texte(f.numero) || String(f.id),
    debut,
    fin,
    date: verifierDate(f.date),
    total,
    montant,
    reste: sommeOuNull(f.reste, 'reste en caisse'),
    signature: signature || null,
    extra: extraDe(f, CLES_DECHARGE),
  })
}
export function dechargeVersFront(e: Decharge): Objet {
  return nettoyer({ id: e.id, numero: e.numero, debut: e.debut, fin: e.fin, date: e.date, total: e.total, montant: e.montant, reste: e.reste, signature: e.signature }, e.extra)
}

// ---------- Matières premières : prix par unité (FCFA, 2 décimales) ----------
const CLES_MATIERE = ['id', 'nom', 'unite', 'prix'] as const
export function matiereVersEntite(f: Objet, rang = 0): Matiere {
  const nom = texte(f.nom)?.trim()
  if (!nom) throw new BadRequestException('La matière première doit avoir un nom')
  const unite = texte(f.unite)?.trim()
  if (!unite) throw new BadRequestException("Indiquez l'unité de la matière première (kg, L, unité…)")
  const prix = Number(f.prix)
  if (!Number.isFinite(prix) || prix < 0) throw new BadRequestException('Le prix de la matière première doit être un nombre positif')
  return Object.assign(new Matiere(), { id: String(f.id), rang, nom: nom.slice(0, 120), unite: unite.slice(0, 20), prix: prix.toFixed(2), extra: extraDe(f, CLES_MATIERE) })
}
export function matiereVersFront(e: Matiere): Objet {
  return nettoyer({ id: e.id, nom: e.nom, unite: e.unite, prix: Number(e.prix) }, e.extra)
}

// ---------- Journal des modifications (entrées non modifiables) ----------
const CLES_JOURNAL = ['id', 'date', 'le', 'action', 'details'] as const
export function journalVersEntite(f: Objet, rang = 0): EntreeJournal {
  const action = texte(f.action)?.trim()
  if (!action) throw new BadRequestException("L'entrée du journal doit avoir une action")
  const le = texte(f.le)
  if (!le || Number.isNaN(Date.parse(le))) throw new BadRequestException("L'entrée du journal doit avoir une date-heure (le)")
  const details = f.details && typeof f.details === 'object' && !Array.isArray(f.details) ? f.details : null
  return Object.assign(new EntreeJournal(), { id: String(f.id), rang, date: verifierDate(f.date), le: le.slice(0, 30), action: action.slice(0, 40), details, extra: extraDe(f, CLES_JOURNAL) })
}
export function journalVersFront(e: EntreeJournal): Objet {
  return nettoyer({ id: e.id, date: e.date, le: e.le, action: e.action, details: e.details }, e.extra)
}

// ---------- Factures des dépenses ----------
const CLES_FACTURE = ['id', 'reference', 'numero', 'fournisseur', 'date', 'montant', 'depenses', 'photos'] as const
export function factureVersEntite(f: Objet, rang = 0): Facture {
  const fournisseur = texte(f.fournisseur)?.trim()
  if (!fournisseur) throw new BadRequestException('Indiquez le fournisseur de la facture')
  const montant = sommeOuNull(f.montant, 'montant de la facture')
  if (montant === null) throw new BadRequestException('Indiquez le montant de la facture')
  return Object.assign(new Facture(), {
    id: String(f.id),
    rang,
    reference: (texte(f.reference)?.trim() || String(f.id)).slice(0, 40),
    numero: texte(f.numero)?.trim().slice(0, 80) || null,
    fournisseur: fournisseur.slice(0, 160),
    date: verifierDate(f.date),
    montant,
    depenses: Array.isArray(f.depenses) ? [...new Set(f.depenses.map(String))] : [],
    photos: Array.isArray(f.photos) ? f.photos : [],
    extra: extraDe(f, CLES_FACTURE),
  })
}
export function factureVersFront(e: Facture): Objet {
  return nettoyer({ id: e.id, reference: e.reference, numero: e.numero, fournisseur: e.fournisseur, date: e.date, montant: e.montant, depenses: e.depenses ?? [], photos: e.photos ?? [] }, e.extra)
}

// ---------- Mouvements de stock (achat, inventaire, perte) ----------
const TYPES_MOUVEMENT = ['achat', 'inventaire', 'perte']
const CLES_MOUVEMENT = ['id', 'date', 'matiereId', 'type', 'quantite', 'prix'] as const
export function mouvementVersEntite(f: Objet, rang = 0): MouvementStock {
  const type = String(f.type ?? '')
  if (!TYPES_MOUVEMENT.includes(type)) throw new BadRequestException('type : achat, inventaire ou perte')
  if (!f.matiereId) throw new BadRequestException('Indiquez la matière première')
  const quantite = Number(f.quantite)
  if (!Number.isFinite(quantite) || quantite < 0 || (type !== 'inventaire' && quantite === 0)) throw new BadRequestException('Quantité invalide')
  const prix = f.prix === null || f.prix === undefined || f.prix === '' ? null : Number(f.prix)
  if (prix !== null && (!Number.isFinite(prix) || prix < 0)) throw new BadRequestException('Prix invalide')
  return Object.assign(new MouvementStock(), {
    id: String(f.id), rang, date: verifierDate(f.date), matiereId: String(f.matiereId), type,
    quantite: quantite.toFixed(3), prix: prix === null ? null : prix.toFixed(2), extra: extraDe(f, CLES_MOUVEMENT),
  })
}
export function mouvementVersFront(e: MouvementStock): Objet {
  return nettoyer({ id: e.id, date: e.date, matiereId: e.matiereId, type: e.type, quantite: Number(e.quantite), prix: e.prix === null ? null : Number(e.prix) }, e.extra)
}
