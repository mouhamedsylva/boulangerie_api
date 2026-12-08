// Paramètres de l'établissement (une seule ligne, id = 1)
import { Body, Controller, Get, Injectable, Put } from '@nestjs/common'
import { DataSource, EntityManager } from 'typeorm'
import { ParametresDto } from '../commun/dto'
import { Objet, parametresVersEntite, parametresVersFront } from '../commun/mappeurs'
import { Parametres } from '../entites'

@Injectable()
export class ParametresService {
  constructor(private readonly ds: DataSource) {}

  async entite(m: EntityManager = this.ds.manager) {
    return m.getRepository(Parametres).findOne({ where: { id: 1 } })
  }

  async lire() {
    return parametresVersFront(await this.entite())
  }

  // Fusion : les champs absents du corps sont conservés
  async enregistrer(corps: Objet, m: EntityManager = this.ds.manager) {
    const actuel = parametresVersFront(await this.entite(m))
    // Les champs non envoyés (undefined après validation) ne doivent pas effacer l'existant
    const envoyes = Object.fromEntries(Object.entries(corps).filter(([, v]) => v !== undefined))
    const e = parametresVersEntite({ ...actuel, ...envoyes })
    e.pinHash = (await this.entite(m))?.pinHash ?? null // le code PIN se change seulement par /auth/pin
    await m.getRepository(Parametres).save(e)
    return parametresVersFront(e)
  }

  // Remplacement complet (synchronisation du front, import)
  async remplacer(corps: Objet, m: EntityManager = this.ds.manager) {
    const e = parametresVersEntite(corps)
    e.pinHash = (await this.entite(m))?.pinHash ?? null // le code PIN est conservé (import, restauration)
    await m.getRepository(Parametres).save(e)
    return parametresVersFront(e)
  }
}

@Controller('parametres')
export class ParametresController {
  constructor(private readonly s: ParametresService) {}
  @Get() lire() { return this.s.lire() }
  @Put() enregistrer(@Body() b: ParametresDto) { return this.s.enregistrer({ ...b }) }
}
