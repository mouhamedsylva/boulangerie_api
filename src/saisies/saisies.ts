// Saisie journalière : production (fabriqué) et ventes (vendu) par jour et par produit
import { Body, Controller, Delete, Get, Injectable, NotFoundException, Param, Put, Query } from '@nestjs/common'
import { DataSource, EntityManager } from 'typeorm'
import { PeriodeDto, SaisieDto } from '../commun/dto'
import { saisieVersEntite, saisieVersFront, saisiesVersFront, verifierDate } from '../commun/mappeurs'
import { Saisie } from '../entites'

@Injectable()
export class SaisiesService {
  constructor(private readonly ds: DataSource) {}

  private repo(m: EntityManager = this.ds.manager) {
    return m.getRepository(Saisie)
  }

  async entites(debut?: string, fin?: string, m?: EntityManager) {
    const q = this.repo(m).createQueryBuilder('s')
    if (debut) q.andWhere('s.date >= :debut', { debut: verifierDate(debut, 'debut') })
    if (fin) q.andWhere('s.date <= :fin', { fin: verifierDate(fin, 'fin') })
    return q.orderBy('s.date', 'ASC').addOrderBy('s.produitId', 'ASC').getMany()
  }

  // Même format que le front : { [date]: { [produitId]: { fabrique, vendu, prixVente } } }
  async lister(debut?: string, fin?: string) {
    return saisiesVersFront(await this.entites(debut, fin))
  }

  async jour(date: string) {
    return saisiesVersFront(await this.entites(date, date))[verifierDate(date)] ?? {}
  }

  async enregistrer(date: string, produitId: string, corps: Record<string, unknown>, m?: EntityManager) {
    const e = saisieVersEntite(date, produitId, corps)
    await this.repo(m).save(e)
    return saisieVersFront(e)
  }

  async supprimer(date: string, produitId: string) {
    const r = await this.repo().delete({ date: verifierDate(date), produitId })
    if (!r.affected) throw new NotFoundException(`Aucune saisie le ${date} pour ${produitId}`)
    return { supprime: `${date}/${produitId}` }
  }

  async supprimerJour(date: string) {
    const r = await this.repo().delete({ date: verifierDate(date) })
    return { supprimees: r.affected ?? 0 }
  }
}

@Controller('saisies')
export class SaisiesController {
  constructor(private readonly s: SaisiesService) {}
  @Get() lister(@Query() p: PeriodeDto) { return this.s.lister(p.debut, p.fin) }
  @Get(':date') jour(@Param('date') date: string) { return this.s.jour(date) }
  @Put(':date/:produitId') enregistrer(@Param('date') date: string, @Param('produitId') produitId: string, @Body() b: SaisieDto) {
    return this.s.enregistrer(date, produitId, { ...b })
  }
  @Delete(':date/:produitId') supprimer(@Param('date') date: string, @Param('produitId') produitId: string) {
    return this.s.supprimer(date, produitId)
  }
  @Delete(':date') supprimerJour(@Param('date') date: string) { return this.s.supprimerJour(date) }
}
