// Entités MySQL : une table par collection de l'application.
// Les identifiants sont ceux générés par le front (varchar) pour garder les liens.
// `rang` conserve l'ordre d'origine des listes ; `extra` reçoit tout champ
// du front non prévu ici, pour qu'aucune donnée ne soit perdue.
import { Column, Entity, Index, JoinColumn, ManyToOne, OneToMany, PrimaryColumn, PrimaryGeneratedColumn } from 'typeorm'

// MySQL renvoie les DECIMAL/BIGINT en texte : les montants sont des entiers (FCFA)
const entier = { type: 'int' as const, nullable: false, default: 0 }
const json = { type: 'json' as const, nullable: true }

@Entity('parametres')
export class Parametres {
  @PrimaryColumn({ type: 'tinyint' })
  id: number

  @Column({ type: 'varchar', length: 120, default: 'Ma Boulangerie' })
  nomBoulangerie: string

  @Column({ type: 'varchar', length: 255, nullable: true })
  adresse: string | null

  @Column({ type: 'varchar', length: 60, nullable: true })
  telephone: string | null

  @Column({ type: 'varchar', length: 128, nullable: true })
  pinHash: string | null

  @Column(json)
  extra: Record<string, unknown> | null
}

@Entity('produits')
export class Produit {
  @PrimaryColumn({ type: 'varchar', length: 40 })
  id: string

  @Column({ type: 'int', default: 0 })
  rang: number

  @Column({ type: 'varchar', length: 120 })
  nom: string

  @Column(entier)
  prix: number

  @Column({ type: 'boolean', default: true })
  actif: boolean

  @Column({ type: 'varchar', length: 40, nullable: true })
  categorie: string | null

  // null = image automatique (catalogue), '' = aucune, sinon chemin ou photo (dataURL)
  @Column({ type: 'longtext', nullable: true })
  image: string | null

  // Activité : 'boulangerie' ou 'patisserie'
  @Column({ type: 'varchar', length: 20, default: 'boulangerie' })
  activite: string

  @Column(json)
  extra: Record<string, unknown> | null
}

// saisies[date][produitId] = { fabrique, vendu, prixVente }
@Entity('saisies')
export class Saisie {
  @PrimaryColumn({ type: 'date' })
  date: string

  @PrimaryColumn({ type: 'varchar', length: 40 })
  produitId: string

  @Column({ type: 'int', nullable: true })
  fabrique: number | null

  @Column({ type: 'int', nullable: true })
  vendu: number | null

  @Column({ type: 'int', nullable: true })
  prixVente: number | null

  @Column(json)
  extra: Record<string, unknown> | null
}

@Entity('depenses')
@Index(['date'])
export class Depense {
  @PrimaryColumn({ type: 'varchar', length: 40 })
  id: string

  @Column({ type: 'int', default: 0 })
  rang: number

  @Column({ type: 'date' })
  date: string

  @Column({ type: 'varchar', length: 160 })
  article: string

  @Column({ type: 'varchar', length: 80, nullable: true })
  quantite: string | null

  @Column(entier)
  montant: number

  @Column(json)
  extra: Record<string, unknown> | null
}

@Entity('abonnements')
export class Abonnement {
  @PrimaryColumn({ type: 'varchar', length: 40 })
  id: string

  @Column({ type: 'int', default: 0 })
  rang: number

  @Column({ type: 'varchar', length: 160 })
  nom: string

  @Column(entier)
  montant: number

  @Column({ type: 'int', default: 1 })
  duree: number

  @Column({ type: 'varchar', length: 20, default: 'mois' })
  unite: string

  @Column({ type: 'date' })
  debut: string

  // exclusive : premier jour qui n'est plus couvert
  @Column({ type: 'date' })
  fin: string

  @Column({ type: 'int', default: 0 })
  renouvellements: number

  @Column({ type: 'boolean', default: false })
  archive: boolean

  @Column(json)
  extra: Record<string, unknown> | null
}

// Ligne de bon de livraison ou de ticket : nom et prix figés au moment de la saisie
abstract class LigneBase {
  @PrimaryGeneratedColumn()
  idLigne: number

  @Column({ type: 'int', default: 0 })
  rang: number

  @Column({ type: 'varchar', length: 40 })
  produitId: string

  @Column({ type: 'varchar', length: 120 })
  nom: string

  @Column(entier)
  quantite: number

  @Column(entier)
  prix: number

  @Column(json)
  extra: Record<string, unknown> | null
}

@Entity('livraisons')
@Index(['date'])
export class Livraison {
  @PrimaryColumn({ type: 'varchar', length: 40 })
  id: string

  @Column({ type: 'int', default: 0 })
  rang: number

  @Column({ type: 'varchar', length: 40, unique: true })
  numero: string

  @Column({ type: 'date' })
  date: string

  @Column({ type: 'varchar', length: 10, nullable: true })
  heure: string | null

  @Column({ type: 'varchar', length: 160 })
  client: string

  @Column({ type: 'varchar', length: 60, nullable: true })
  telephone: string | null

  @Column({ type: 'varchar', length: 255, nullable: true })
  lieu: string | null

  @Column({ type: 'varchar', length: 120, nullable: true })
  livreur: string | null

  @Column({ type: 'text', nullable: true })
  note: string | null

  @Column({ type: 'enum', enum: ['a-livrer', 'livree', 'annulee'], default: 'a-livrer' })
  statut: 'a-livrer' | 'livree' | 'annulee'

  @Column({ type: 'boolean', default: false })
  paye: boolean

  @Column(json)
  historique: { le: string; action: string }[] | null

  @Column(json)
  extra: Record<string, unknown> | null

  @OneToMany(() => LivraisonLigne, (l) => l.livraison)
  lignes: LivraisonLigne[]
}

@Entity('livraison_lignes')
export class LivraisonLigne extends LigneBase {
  @Column({ type: 'varchar', length: 40 })
  livraisonId: string

  @ManyToOne(() => Livraison, (l) => l.lignes, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'livraisonId' })
  livraison: Livraison
}

// Ticket de caisse
@Entity('ventes')
@Index(['date'])
export class Vente {
  @PrimaryColumn({ type: 'varchar', length: 40 })
  id: string

  @Column({ type: 'int', default: 0 })
  rang: number

  @Column({ type: 'varchar', length: 40, unique: true })
  numero: string

  @Column({ type: 'date' })
  date: string

  // horodatage ISO du ticket
  @Column({ type: 'varchar', length: 32 })
  le: string

  @Column(entier)
  total: number

  @Column({ type: 'enum', enum: ['especes', 'wave', 'orange-money'], default: 'especes' })
  mode: 'especes' | 'wave' | 'orange-money'

  @Column({ type: 'int', nullable: true })
  recu: number | null

  @Column({ type: 'boolean', default: false })
  annule: boolean

  @Column(json)
  extra: Record<string, unknown> | null

  @OneToMany(() => VenteLigne, (l) => l.vente)
  lignes: VenteLigne[]
}

@Entity('vente_lignes')
export class VenteLigne extends LigneBase {
  @Column({ type: 'varchar', length: 40 })
  venteId: string

  @ManyToOne(() => Vente, (v) => v.lignes, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'venteId' })
  vente: Vente
}

// Comptage de la caisse (argent présent à un instant donné)
@Entity('comptages')
@Index(['date'])
export class Comptage {
  @PrimaryColumn({ type: 'varchar', length: 40 })
  id: string

  @Column({ type: 'int', default: 0 })
  rang: number

  @Column({ type: 'date' })
  date: string

  @Column({ type: 'varchar', length: 32 })
  le: string

  @Column(entier)
  montant: number

  @Column({ type: 'varchar', length: 160, nullable: true })
  note: string | null

  // Activité : 'boulangerie' ou 'patisserie'
  @Column({ type: 'varchar', length: 20, default: 'boulangerie' })
  activite: string

  @Column(json)
  extra: Record<string, unknown> | null
}

// MySQL renvoie les DECIMAL en texte : conversion en nombre (null conservé)
const kilos = { to: (v: number | null) => v, from: (v: string | null) => (v == null ? null : Number(v)) }

// Farine du jour (une ligne par jour : id = date) : utilisée et restante, en kg
@Entity('farine')
export class Farine {
  @PrimaryColumn({ type: 'varchar', length: 40 })
  id: string

  @Column({ type: 'int', default: 0 })
  rang: number

  @Index({ unique: true })
  @Column({ type: 'date' })
  date: string

  // kilos utilisés dans la journée, décimales permises (ex. 12,5 kg) ; null = non saisi
  @Column({ type: 'decimal', precision: 8, scale: 2, nullable: true, transformer: kilos })
  kg: number | null

  // kilos utilisés par la pâtisserie (même stock de farine) ; null = non saisi
  @Column({ name: 'kg_patisserie', type: 'decimal', precision: 8, scale: 2, nullable: true, transformer: kilos })
  kgPatisserie: number | null

  // kilos de farine restant en stock (commun aux deux activités) (fin de journée) ; null = non saisi
  @Column({ type: 'decimal', precision: 8, scale: 2, nullable: true, transformer: kilos })
  restant: number | null

  @Column(json)
  extra: Record<string, unknown> | null
}

// Invendus d'un produit pour un jour (id = date_produitId) : ce que deviennent
// les pains restants. Les pains revendus le sont le lendemain, à prix réduit.
@Entity('invendus')
@Index(['date'])
export class Invendu {
  @PrimaryColumn({ type: 'varchar', length: 90 })
  id: string

  @Column({ type: 'int', default: 0 })
  rang: number

  @Column({ type: 'date' })
  date: string

  @Column({ type: 'varchar', length: 40 })
  produitId: string

  @Column(entier)
  jete: number

  @Column(entier)
  donne: number

  @Column(entier)
  revendu: number

  @Column(entier)
  transforme: number

  // prix unitaire de revente (FCFA) ; null = prix du produit
  @Column({ type: 'int', nullable: true })
  prixRevente: number | null

  @Column(json)
  extra: Record<string, unknown> | null
}

// Clôture d'une journée (id = date) : récapitulatif figé au moment de la validation.
// Une journée clôturée est verrouillée dans l'application.
@Entity('clotures')
export class Cloture {
  @PrimaryColumn({ type: 'varchar', length: 40 })
  id: string

  @Column({ type: 'int', default: 0 })
  rang: number

  @Index({ unique: true })
  @Column({ type: 'date' })
  date: string

  @Column({ type: 'varchar', length: 32 })
  le: string

  @Column(json)
  recap: Record<string, unknown> | null

  @Column({ type: 'varchar', length: 255, nullable: true })
  note: string | null

  @Column(json)
  extra: Record<string, unknown> | null
}

// Repas du personnel (une ligne par jour : id = date) : sommes prises pour le
// petit-déjeuner et le déjeuner, retirées de la vente totale de pain. null = non saisi.
@Entity('repas')
export class Repas {
  @PrimaryColumn({ type: 'varchar', length: 40 })
  id: string

  @Column({ type: 'int', default: 0 })
  rang: number

  @Index({ unique: true })
  @Column({ type: 'date' })
  date: string

  @Column({ type: 'int', nullable: true })
  petitDejeuner: number | null

  @Column({ type: 'int', nullable: true })
  dejeuner: number | null

  @Column(json)
  extra: Record<string, unknown> | null
}

// Paiements reçus par Wave (une ligne par jour : id = date), communs aux deux activités.
// Encaissé = espèces comptées + Wave.
@Entity('wave')
export class Wave {
  @PrimaryColumn({ type: 'varchar', length: 40 })
  id: string

  @Column({ type: 'int', default: 0 })
  rang: number

  @Index({ unique: true })
  @Column({ type: 'date' })
  date: string

  @Column({ type: 'int' })
  montant: number

  @Column(json)
  extra: Record<string, unknown> | null
}

// Sommes versées par le propriétaire dans la caisse (une ligne par jour : id = date).
// Pas des ventes : elles s'ajoutent à l'argent attendu en caisse.
@Entity('versements')
export class Versement {
  @PrimaryColumn({ type: 'varchar', length: 40 })
  id: string

  @Column({ type: 'int', default: 0 })
  rang: number

  @Index({ unique: true })
  @Column({ type: 'date' })
  date: string

  @Column({ type: 'int' })
  montant: number

  @Column(json)
  extra: Record<string, unknown> | null
}

// Sacs de pains invendus (50 kg) vendus : une ligne par jour (id = date).
// Suivi à part : n'entre ni dans les ventes ni dans la caisse.
@Entity('sacs_invendus')
export class SacInvendus {
  @PrimaryColumn({ type: 'varchar', length: 40 })
  id: string

  @Column({ type: 'int', default: 0 })
  rang: number

  @Index({ unique: true })
  @Column({ type: 'date' })
  date: string

  @Column({ type: 'int', default: 0 })
  sacs: number

  @Column({ type: 'int', default: 0 })
  prix: number

  @Column(json)
  extra: Record<string, unknown> | null
}

// Décharge : somme remise au propriétaire pour une période (date de remise + signature).
// total = somme totale de la période ; montant = somme remise ; reste = reste en caisse (note)
@Entity('decharges')
export class Decharge {
  @PrimaryColumn({ type: 'varchar', length: 40 })
  id: string

  @Column({ type: 'int', default: 0 })
  rang: number

  @Column({ type: 'varchar', length: 30 })
  numero: string

  @Column({ type: 'date' })
  debut: string

  @Column({ type: 'date' })
  fin: string

  // Date de remise de la somme
  @Index('IDX_decharges_date')
  @Column({ type: 'date' })
  date: string

  @Column({ type: 'int' })
  total: number

  @Column({ type: 'int' })
  montant: number

  @Column({ type: 'int', nullable: true })
  reste: number | null

  // Signature du propriétaire (image PNG/JPEG en dataURL)
  @Column({ type: 'longtext', nullable: true })
  signature: string | null

  @Column(json)
  extra: Record<string, unknown> | null
}

// Matière première (farine, levure, sucre…) : prix d'achat par unité, pour le coût de revient.
// Les recettes sont rangées dans les produits (champ « recette », colonne extra).
@Entity('matieres')
export class Matiere {
  @PrimaryColumn({ type: 'varchar', length: 40 })
  id: string

  @Column({ type: 'int', default: 0 })
  rang: number

  @Column({ type: 'varchar', length: 120 })
  nom: string

  // kg, g, L, unité, sac…
  @Column({ type: 'varchar', length: 20 })
  unite: string

  // Prix d'une unité en FCFA (2 décimales : 0,35 FCFA le gramme)
  @Column({ type: 'decimal', precision: 14, scale: 2, default: 0 })
  prix: string

  @Column(json)
  extra: Record<string, unknown> | null
}

// Journal des modifications : clôtures, réouvertures (motif), absences de livraison déclarées.
// Une entrée n'est jamais modifiée ni supprimée (trace d'audit).
@Entity('journal')
export class EntreeJournal {
  @PrimaryColumn({ type: 'varchar', length: 40 })
  id: string

  @Column({ type: 'int', default: 0 })
  rang: number

  // Jour concerné
  @Index('IDX_journal_date')
  @Column({ type: 'date' })
  date: string

  // Date-heure de l'action (ISO)
  @Column({ type: 'varchar', length: 30 })
  le: string

  @Column({ type: 'varchar', length: 40 })
  action: string

  @Column(json)
  details: Record<string, unknown> | null

  @Column(json)
  extra: Record<string, unknown> | null
}

// Mouvement de stock d'une matière première : achat (entrée), inventaire (quantité comptée)
// ou perte (sortie). La consommation de la production est calculée par l'application (recettes).
@Entity('mouvements_stock')
export class MouvementStock {
  @PrimaryColumn({ type: 'varchar', length: 40 })
  id: string

  @Column({ type: 'int', default: 0 })
  rang: number

  @Index('IDX_mouvements_stock_date')
  @Column({ type: 'date' })
  date: string

  @Column({ type: 'varchar', length: 40 })
  matiereId: string

  // achat | inventaire | perte
  @Column({ type: 'varchar', length: 20 })
  type: string

  @Column({ type: 'decimal', precision: 14, scale: 3 })
  quantite: string

  // Prix d'une unité payé (achats)
  @Column({ type: 'decimal', precision: 14, scale: 2, nullable: true })
  prix: string | null

  @Column(json)
  extra: Record<string, unknown> | null
}

// Facture d'un fournisseur : une facture peut couvrir plusieurs dépenses.
// Le lien est ici (et non dans la dépense) : on peut ajouter la facture d'une ancienne dépense
// sans modifier une journée clôturée.
@Entity('factures')
export class Facture {
  @PrimaryColumn({ type: 'varchar', length: 40 })
  id: string

  @Column({ type: 'int', default: 0 })
  rang: number

  // Numéro de classement donné par l'application (F-2026-001), à recopier sur le papier
  @Column({ type: 'varchar', length: 40 })
  reference: string

  // Numéro écrit sur la facture par le fournisseur (facultatif)
  @Column({ type: 'varchar', length: 80, nullable: true })
  numero: string | null

  @Column({ type: 'varchar', length: 160 })
  fournisseur: string

  @Index('IDX_factures_date')
  @Column({ type: 'date' })
  date: string

  @Column(entier)
  montant: number

  // Identifiants des dépenses couvertes
  @Column(json)
  depenses: string[] | null

  // [{ id, le, taille }] ; l'image est dans facture_photos
  @Column(json)
  photos: Record<string, unknown>[] | null

  @Column(json)
  extra: Record<string, unknown> | null
}

// Photo d'une facture. Jamais renvoyée avec les données : lue une par une.
@Entity('facture_photos')
export class FacturePhoto {
  @PrimaryColumn({ type: 'varchar', length: 40 })
  id: string

  @Index('IDX_facture_photos_facture')
  @Column({ type: 'varchar', length: 40 })
  factureId: string

  @Column({ type: 'varchar', length: 40 })
  type: string

  @Column({ type: 'int', default: 0 })
  taille: number

  @Column({ type: 'varchar', length: 30 })
  le: string

  @Column({ type: 'longblob' })
  contenu: Buffer
}

export const ENTITES = [Parametres, Produit, Saisie, Depense, Abonnement, Livraison, LivraisonLigne, Vente, VenteLigne, Comptage, Farine, Invendu, Cloture, Repas, Wave, Versement, Decharge, SacInvendus, Matiere, EntreeJournal, MouvementStock, Facture, FacturePhoto]
