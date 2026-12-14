// Endpoints REST des collections (préfixe global /api)
import { Body, Controller, Delete, Get, Param, Patch, Post, Put, Query } from '@nestjs/common'
import { DechargeDto, AbonnementDto, ClotureDto, ComptageDto, DepenseDto, FarineDto, InvenduDto, RepasDto, WaveDto, VersementDto, SacDto, MatiereDto, JournalDto, MouvementDto, FactureDto, PhotoDto, EncaisserReleveDto, LivraisonDto, PeriodeDto, ProduitDto, StatutLivraisonDto, VenteDto } from '../commun/dto'
import { verifierDate } from '../commun/mappeurs'
import { DechargesService, AbonnementsService, CloturesService, ComptagesService, DepensesService, FarineService, InvendusService, LivraisonsService, ProduitsService, RepasService, VentesService, VersementsService, WaveService, SacsService, MatieresService, JournalService, MouvementsService, FacturesService } from './services'

@Controller('produits')
export class ProduitsController {
  constructor(private readonly s: ProduitsService) {}
  @Get() lister(@Query('actif') actif?: string) {
    return this.s.lister(actif === undefined ? {} : { actif: actif === 'true' || actif === '1' ? '1' : '0' })
  }
  @Get(':id') lire(@Param('id') id: string) { return this.s.lire(id) }
  @Post() creer(@Body() b: ProduitDto) { return this.s.creer(b) }
  @Put(':id') enregistrer(@Param('id') id: string, @Body() b: ProduitDto) { return this.s.enregistrer({ ...b, id }) }
  @Delete(':id') supprimer(@Param('id') id: string) { return this.s.supprimer(id) }
}

@Controller('depenses')
export class DepensesController {
  constructor(private readonly s: DepensesService) {}
  @Get() lister(@Query() p: PeriodeDto) { return this.s.lister({ debut: p.debut, fin: p.fin }) }
  @Get('total') total(@Query() p: PeriodeDto) { return this.s.total(p.debut, p.fin) }
  @Get(':id') lire(@Param('id') id: string) { return this.s.lire(id) }
  @Post() creer(@Body() b: DepenseDto) { return this.s.creer(b) }
  @Put(':id') enregistrer(@Param('id') id: string, @Body() b: DepenseDto) { return this.s.enregistrer({ ...b, id }) }
  @Delete(':id') supprimer(@Param('id') id: string) { return this.s.supprimer(id) }
}

@Controller('abonnements')
export class AbonnementsController {
  constructor(private readonly s: AbonnementsService) {}
  @Get() lister() { return this.s.lister() }
  @Get(':id') lire(@Param('id') id: string) { return this.s.lire(id) }
  @Post() creer(@Body() b: AbonnementDto) { return this.s.creer(b) }
  @Put(':id') enregistrer(@Param('id') id: string, @Body() b: AbonnementDto) { return this.s.enregistrer({ ...b, id }) }
  @Delete(':id') supprimer(@Param('id') id: string) { return this.s.supprimer(id) }
}

@Controller('livraisons')
export class LivraisonsController {
  constructor(private readonly s: LivraisonsService) {}
  @Get() lister(@Query() p: PeriodeDto, @Query('statut') statut?: string, @Query('client') client?: string) {
    return this.s.rechercher({ ...p, statut, client })
  }
  // Relevés mensuels : /api/livraisons/releves?mois=2026-12
  @Get('releves') releves(@Query('mois') moisDemande?: string) {
    const mois = moisDemande || new Date().toISOString().slice(0, 7)
    verifierDate(`${mois.slice(0, 7)}-01`, 'mois')
    return this.s.releves(mois)
  }
  @Post('releves/encaisser') encaisser(@Body() b: EncaisserReleveDto) { return this.s.encaisserReleve(b.mois, b.cle) }
  @Get(':id') lire(@Param('id') id: string) { return this.s.lire(id) }
  @Post() creer(@Body() b: LivraisonDto) { return this.s.creer(b) }
  @Put(':id') enregistrer(@Param('id') id: string, @Body() b: LivraisonDto) { return this.s.enregistrer({ ...b, id }) }
  @Patch(':id/statut') statut(@Param('id') id: string, @Body() b: StatutLivraisonDto) { return this.s.changerStatut(id, b.statut, b.motif) }
  @Delete(':id') supprimer(@Param('id') id: string) { return this.s.supprimer(id) }
}

// Tickets de caisse. Les quantités vendues sont reportées dans /saisies par le front.
@Controller('ventes')
export class VentesController {
  constructor(private readonly s: VentesService) {}
  @Get() lister(@Query() p: PeriodeDto, @Query('date') date?: string) {
    return date ? this.s.lister({ debut: date, fin: date }) : this.s.lister({ debut: p.debut, fin: p.fin })
  }
  @Get(':id') lire(@Param('id') id: string) { return this.s.lire(id) }
  @Post() creer(@Body() b: VenteDto) { return this.s.creer(b) }
  @Put(':id') enregistrer(@Param('id') id: string, @Body() b: VenteDto) { return this.s.enregistrer({ ...b, id }) }
  @Patch(':id/annuler') annuler(@Param('id') id: string) { return this.s.annuler(id) }
  @Delete(':id') supprimer(@Param('id') id: string) { return this.s.supprimer(id) }
}

@Controller('comptages')
export class ComptagesController {
  constructor(private readonly s: ComptagesService) {}
  @Get() lister(@Query() p: PeriodeDto, @Query('date') date?: string) {
    return date ? this.s.lister({ debut: date, fin: date }) : this.s.lister({ debut: p.debut, fin: p.fin })
  }
  @Get('total') total(@Query() p: PeriodeDto) { return this.s.total(p.debut, p.fin, p.activite) }
  @Get(':id') lire(@Param('id') id: string) { return this.s.lire(id) }
  @Post() creer(@Body() b: ComptageDto) { return this.s.creer(b) }
  @Put(':id') enregistrer(@Param('id') id: string, @Body() b: ComptageDto) { return this.s.enregistrer({ ...b, id }) }
  @Delete(':id') supprimer(@Param('id') id: string) { return this.s.supprimer(id) }
}

// Farine utilisée par jour (id = date AAAA-MM-JJ)
@Controller('farine')
export class FarineController {
  constructor(private readonly s: FarineService) {}
  @Get() lister(@Query() p: PeriodeDto) { return this.s.lister({ debut: p.debut, fin: p.fin }) }
  @Get('total') total(@Query() p: PeriodeDto) { return this.s.total(p.debut, p.fin, p.activite) }
  @Get(':id') lire(@Param('id') id: string) { return this.s.lire(id) }
  @Post() creer(@Body() b: FarineDto) { return this.s.creer({ ...b, id: b.id ?? b.date }) }
  @Put(':id') enregistrer(@Param('id') id: string, @Body() b: FarineDto) { return this.s.enregistrer({ ...b, id }) }
  @Delete(':id') supprimer(@Param('id') id: string) { return this.s.supprimer(id) }
}

// Invendus et pertes (id = date_produitId)
@Controller('invendus')
export class InvendusController {
  constructor(private readonly s: InvendusService) {}
  @Get() lister(@Query() p: PeriodeDto, @Query('date') date?: string) {
    return date ? this.s.lister({ debut: date, fin: date }) : this.s.lister({ debut: p.debut, fin: p.fin })
  }
  @Get('total') total(@Query() p: PeriodeDto) { return this.s.total(p.debut, p.fin) }
  @Get(':id') lire(@Param('id') id: string) { return this.s.lire(id) }
  @Post() creer(@Body() b: InvenduDto) { return this.s.creer({ ...b, id: b.id ?? `${b.date}_${b.produitId}` }) }
  @Put(':id') enregistrer(@Param('id') id: string, @Body() b: InvenduDto) { return this.s.enregistrer({ ...b, id }) }
  @Delete(':id') supprimer(@Param('id') id: string) { return this.s.supprimer(id) }
}

// Clôtures de journée (id = date AAAA-MM-JJ) ; DELETE = rouvrir la journée
@Controller('clotures')
export class CloturesController {
  constructor(private readonly s: CloturesService) {}
  @Get() lister(@Query() p: PeriodeDto) { return this.s.lister({ debut: p.debut, fin: p.fin }) }
  @Get(':id') lire(@Param('id') id: string) { return this.s.lire(id) }
  @Post() creer(@Body() b: ClotureDto) { return this.s.creer({ ...b, id: b.id ?? b.date }) }
  @Put(':id') enregistrer(@Param('id') id: string, @Body() b: ClotureDto) { return this.s.enregistrer({ ...b, id }) }
  @Delete(':id') supprimer(@Param('id') id: string) { return this.s.supprimer(id) }
}

// Repas du personnel (id = date AAAA-MM-JJ), retirés de la vente totale
@Controller('repas')
export class RepasController {
  constructor(private readonly s: RepasService) {}
  @Get() lister(@Query() p: PeriodeDto) { return this.s.lister({ debut: p.debut, fin: p.fin }) }
  @Get('total') total(@Query() p: PeriodeDto) { return this.s.total(p.debut, p.fin) }
  @Get(':id') lire(@Param('id') id: string) { return this.s.lire(id) }
  @Post() creer(@Body() b: RepasDto) { return this.s.creer({ ...b, id: b.id ?? b.date }) }
  @Put(':id') enregistrer(@Param('id') id: string, @Body() b: RepasDto) { return this.s.enregistrer({ ...b, id }) }
  @Delete(':id') supprimer(@Param('id') id: string) { return this.s.supprimer(id) }
}

// Paiements reçus par Wave (id = date AAAA-MM-JJ), communs aux deux activités
@Controller('wave')
export class WaveController {
  constructor(private readonly s: WaveService) {}
  @Get() lister(@Query() p: PeriodeDto) { return this.s.lister({ debut: p.debut, fin: p.fin }) }
  @Get('total') total(@Query() p: PeriodeDto) { return this.s.total(p.debut, p.fin) }
  @Get(':id') lire(@Param('id') id: string) { return this.s.lire(id) }
  @Post() creer(@Body() b: WaveDto) { return this.s.creer({ ...b, id: b.id ?? b.date }) }
  @Put(':id') enregistrer(@Param('id') id: string, @Body() b: WaveDto) { return this.s.enregistrer({ ...b, id }) }
  @Delete(':id') supprimer(@Param('id') id: string) { return this.s.supprimer(id) }
}

// Sommes versées par le propriétaire dans la caisse (id = date AAAA-MM-JJ)
@Controller('versements')
export class VersementsController {
  constructor(private readonly s: VersementsService) {}
  @Get() lister(@Query() p: PeriodeDto) { return this.s.lister({ debut: p.debut, fin: p.fin }) }
  @Get('total') total(@Query() p: PeriodeDto) { return this.s.total(p.debut, p.fin) }
  @Get(':id') lire(@Param('id') id: string) { return this.s.lire(id) }
  @Post() creer(@Body() b: VersementDto) { return this.s.creer({ ...b, id: b.id ?? b.date }) }
  @Put(':id') enregistrer(@Param('id') id: string, @Body() b: VersementDto) { return this.s.enregistrer({ ...b, id }) }
  @Delete(':id') supprimer(@Param('id') id: string) { return this.s.supprimer(id) }
}

// Décharges : sommes remises au propriétaire (période, date de remise, signature)
@Controller('decharges')
export class DechargesController {
  constructor(private readonly s: DechargesService) {}
  @Get() lister(@Query() p: PeriodeDto) { return this.s.lister({ debut: p.debut, fin: p.fin }) }
  @Get(':id') lire(@Param('id') id: string) { return this.s.lire(id) }
  @Post() creer(@Body() b: DechargeDto) { return this.s.creer(b) }
  @Put(':id') enregistrer(@Param('id') id: string, @Body() b: DechargeDto) { return this.s.enregistrer({ ...b, id }) }
  @Delete(':id') supprimer(@Param('id') id: string) { return this.s.supprimer(id) }
}

@Controller('sacs')
export class SacsController {
  constructor(private readonly s: SacsService) {}
  @Get() lister(@Query() p: PeriodeDto) { return this.s.lister({ debut: p.debut, fin: p.fin }) }
  @Get(':id') lire(@Param('id') id: string) { return this.s.lire(id) }
  @Post() creer(@Body() b: SacDto) { return this.s.creer({ ...b, id: b.id ?? b.date }) }
  @Put(':id') enregistrer(@Param('id') id: string, @Body() b: SacDto) { return this.s.enregistrer({ ...b, id }) }
  @Delete(':id') supprimer(@Param('id') id: string) { return this.s.supprimer(id) }
}

// Matières premières (coût de revient)
@Controller('matieres')
export class MatieresController {
  constructor(private readonly s: MatieresService) {}
  @Get() lister() { return this.s.lister() }
  @Get(':id') lire(@Param('id') id: string) { return this.s.lire(id) }
  @Post() creer(@Body() b: MatiereDto) { return this.s.creer(b) }
  @Put(':id') enregistrer(@Param('id') id: string, @Body() b: MatiereDto) { return this.s.enregistrer({ ...b, id }) }
  @Delete(':id') supprimer(@Param('id') id: string) { return this.s.supprimer(id) }
}

// Journal des modifications : lecture et ajout seulement (DELETE refusé)
@Controller('journal')
export class JournalController {
  constructor(private readonly s: JournalService) {}
  @Get() lister(@Query() p: PeriodeDto) { return this.s.lister({ debut: p.debut, fin: p.fin }) }
  @Get(':id') lire(@Param('id') id: string) { return this.s.lire(id) }
  @Post() creer(@Body() b: JournalDto) { return this.s.creer(b) }
  @Put(':id') enregistrer(@Param('id') id: string, @Body() b: JournalDto) { return this.s.enregistrer({ ...b, id }) }
  @Delete(':id') supprimer() { return this.s.supprimer() }
}

// Stock des matières premières : achats, inventaires, pertes
@Controller('mouvements')
export class MouvementsController {
  constructor(private readonly s: MouvementsService) {}
  @Get() lister(@Query() p: PeriodeDto) { return this.s.lister({ debut: p.debut, fin: p.fin }) }
  @Get(':id') lire(@Param('id') id: string) { return this.s.lire(id) }
  @Post() creer(@Body() b: MouvementDto) { return this.s.creer(b) }
  @Put(':id') enregistrer(@Param('id') id: string, @Body() b: MouvementDto) { return this.s.enregistrer({ ...b, id }) }
  @Delete(':id') supprimer(@Param('id') id: string) { return this.s.supprimer(id) }
}

// Factures des dépenses ; les photos se lisent une par une
@Controller('factures')
export class FacturesController {
  constructor(private readonly s: FacturesService) {}
  @Get() lister(@Query() p: PeriodeDto) { return this.s.lister({ debut: p.debut, fin: p.fin }) }
  @Get(':id') lire(@Param('id') id: string) { return this.s.lire(id) }
  @Post() creer(@Body() b: FactureDto) { return this.s.creer(b) }
  @Put(':id') enregistrer(@Param('id') id: string, @Body() b: FactureDto) { return this.s.enregistrer({ ...b, id }) }
  @Delete(':id') supprimer(@Param('id') id: string) { return this.s.supprimer(id) }
  @Post(':id/photos') ajouterPhoto(@Param('id') id: string, @Body() b: PhotoDto) { return this.s.ajouterPhoto(id, b.id, b.image) }
  @Get(':id/photos/:photo') lirePhoto(@Param('id') id: string, @Param('photo') photo: string) { return this.s.lirePhoto(id, photo) }
}

export const CONTROLEURS_COLLECTIONS = [ProduitsController, DepensesController, AbonnementsController, LivraisonsController, VentesController, ComptagesController, FarineController, InvendusController, CloturesController, RepasController, WaveController, VersementsController, DechargesController, SacsController, MatieresController, JournalController, MouvementsController, FacturesController]
