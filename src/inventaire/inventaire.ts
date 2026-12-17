// Inventaire d'une période, calculé côté serveur (même règle que src/lib/inventaire.js) :
// stock restant = fabriqué − vendu (table de vente) ; les livraisons sont comptées à part.
// Montant = ventes boutique (prix enregistré à la vente) + livraisons effectuées
//         + revente des invendus de la veille (à prix réduit)
//         − repas du personnel (petit-déjeuner, déjeuner) : total.montant est net, total.montantBrut avant déduction.
import { Controller, Get, Injectable, Query } from '@nestjs/common'
import { PeriodeDto } from '../commun/dto'
import { Objet, verifierDate } from '../commun/mappeurs'
import { ComptagesService, DepensesService, FarineService, InvendusService, LivraisonsService, ProduitsService, RepasService, VersementsService, WaveService } from '../ressources/services'
import { SaisiesService } from '../saisies/saisies'

const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
// Jour précédent (AAAA-MM-JJ)
const veille = (j: string) => {
  const [a, m, x] = j.split('-').map(Number)
  return iso(new Date(a, m - 1, x - 1))
}

const aujourdhui = () => {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

@Injectable()
export class InventaireService {
  constructor(
    private readonly produits: ProduitsService,
    private readonly saisies: SaisiesService,
    private readonly livraisons: LivraisonsService,
    private readonly depenses: DepensesService,
    private readonly comptages: ComptagesService,
    private readonly farine: FarineService,
    private readonly invendus: InvendusService,
    private readonly repas: RepasService,
    private readonly wave: WaveService,
    private readonly versements: VersementsService,
  ) {}

  // activite : 'boulangerie' | 'patisserie' (absent = les deux). Les dépenses sont communes :
  // le résultat (ventes − dépenses) n'est calculé que pour l'ensemble.
  async calculer(debut: string, fin: string, activite?: string) {
    verifierDate(debut, 'debut')
    verifierDate(fin, 'fin')
    const [produits, saisies, livrees, invendusVeille, invendus] = await Promise.all([
      this.produits.lister(),
      this.saisies.lister(debut, fin),
      this.livraisons.lister({ debut, fin, statut: 'livree' }),
      // Pains invendus de la veille, revendus pendant la période
      this.invendus.lister({ debut: veille(debut), fin: veille(fin) }),
      this.invendus.total(debut, fin),
    ])
    const produitsVus = activite ? produits.filter((p) => (p.activite || 'boulangerie') === activite) : produits
    const parId = new Map(produitsVus.map((p) => [p.id, p]))
    const lignes = new Map<string, Objet>()
    const ligne = (p: Objet) => {
      if (!lignes.has(p.id)) lignes.set(p.id, { produit: p, fabrique: 0, vendu: 0, livre: 0, livreBoutique: 0, montant: 0, montantLivre: 0, revendu: 0, montantRevente: 0, prix: new Set<number>() })
      return lignes.get(p.id) as Objet
    }

    for (const parProduit of Object.values(saisies)) {
      for (const [produitId, s] of Object.entries(parProduit)) {
        const p = parId.get(produitId)
        if (!p) continue
        const l = ligne(p)
        const vendu = s.vendu || 0
        const prix = s.prixVente ?? p.prix
        l.fabrique += s.fabrique || 0
        l.vendu += vendu
        l.montant += vendu * prix
        if (vendu > 0) l.prix.add(prix)
      }
    }
    for (const liv of livrees) {
      for (const x of liv.lignes) {
        const p = parId.get(x.produitId)
        if (!p) continue
        const l = ligne(p)
        // Pains retournés par le client : déduits du bon, ils reviennent dans le restant (invendus)
        const retour = Math.max(0, Math.min(Number(x.retour) || 0, x.quantite || 0))
        const net = x.quantite - retour
        l.livre += net
        // Pains pris dans le stock de la boutique : retirés du restant (retours déduits)
        if (liv.depuisBoutique === true) l.livreBoutique += x.quantite
        l.livreBoutique -= retour
        l.montantLivre += net * x.prix
        l.montant += net * x.prix
      }
    }
    for (const x of invendusVeille) {
      const p = parId.get(x.produitId)
      if (!p || !x.revendu) continue
      const l = ligne(p)
      const m = x.revendu * (x.prixRevente ?? p.prix)
      l.revendu += x.revendu
      l.montantRevente += m
      l.montant += m
    }
    for (const p of produitsVus) if (p.actif) ligne(p)

    const resultat = [...lignes.values()]
      .map((l) => ({
        id: l.produit.id,
        nom: l.produit.nom,
        prix: l.prix.size === 1 ? [...l.prix][0] : l.prix.size === 0 ? l.produit.prix : null,
        fabrique: l.fabrique,
        vendu: l.vendu,
        livre: l.livre,
        livreBoutique: l.livreBoutique,
        sortis: l.vendu + l.livre,
        restant: l.fabrique - l.vendu - l.livreBoutique,
        montant: l.montant,
        montantLivre: l.montantLivre,
        revendu: l.revendu,
        montantRevente: l.montantRevente,
      }))
      .sort((a, b) => a.nom.localeCompare(b.nom, 'fr'))

    const total = resultat.reduce(
      (t, l) => ({
        fabrique: t.fabrique + l.fabrique,
        vendu: t.vendu + l.vendu,
        livre: t.livre + l.livre,
        sortis: t.sortis + l.sortis,
        restant: t.restant + l.restant,
        montant: t.montant + l.montant,
        montantLivre: t.montantLivre + l.montantLivre,
        revendu: t.revendu + l.revendu,
        montantRevente: t.montantRevente + l.montantRevente,
      }),
      { fabrique: 0, vendu: 0, livre: 0, sortis: 0, restant: 0, montant: 0, montantLivre: 0, revendu: 0, montantRevente: 0 } as Objet,
    )

    const [depenses, caisse, farine, repas, wave, versements] = await Promise.all([
      this.depenses.total(debut, fin),
      this.comptages.total(debut, fin, activite),
      this.farine.total(debut, fin, activite),
      this.repas.total(debut, fin),
      this.wave.total(debut, fin),
      this.versements.total(debut, fin),
    ])
    // Repas du personnel : boulangerie (la farine est déjà comptée par activité ; le stock restant est commun)
    if (activite === 'patisserie') Object.assign(repas, { petitDejeuner: 0, dejeuner: 0, total: 0 })
    // Invendus des seuls produits de l'activité
    const invendusVus = { jete: 0, donne: 0, revendu: 0, transforme: 0 }
    for (const x of invendus.parJour) if (parId.has(x.produitId)) for (const k of Object.keys(invendusVus) as (keyof typeof invendusVus)[]) invendusVus[k] += x[k] || 0
    total.montantBrut = total.montant
    total.repas = repas.total
    // Transferts Wave : ventes en plus (communs, seulement sans filtre d'activité)
    total.wave = activite ? 0 : wave.total
    total.montant = total.montantBrut - repas.total + total.wave
    return {
      debut,
      fin,
      activite: activite ?? 'tout',
      lignes: resultat,
      total,
      depenses: depenses.total,
      resultat: activite ? null : total.montant - depenses.total,
      caisse: { montant: caisse.montant, jours: caisse.jours, dernier: caisse.dernier },
      // Wave : commun aux deux activités (null quand une seule activité est demandée)
      wave: activite ? null : { total: wave.total, jours: wave.jours },
      encaisse: activite ? null : caisse.montant + wave.total,
      // Sommes versées par le propriétaire dans la caisse (pas des ventes)
      versements: activite ? null : { total: versements.total, jours: versements.jours },
      farine: { kg: farine.kg, jours: farine.jours, restant: farine.restant, dateRestant: farine.dateRestant },
      repas: { petitDejeuner: repas.petitDejeuner, dejeuner: repas.dejeuner, total: repas.total },
      // Devenir des pains restants fabriqués sur la période
      invendus: invendusVus,
    }
  }
}

@Controller('inventaire')
export class InventaireController {
  constructor(private readonly s: InventaireService) {}
  // /api/inventaire?debut=2026-12-01&fin=2026-12-03 (par défaut : aujourd'hui)
  @Get() calculer(@Query() p: PeriodeDto) {
    const debut = p.debut ?? aujourdhui()
    return this.s.calculer(debut, p.fin ?? debut, p.activite)
  }
}
