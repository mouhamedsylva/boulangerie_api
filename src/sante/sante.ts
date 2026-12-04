// État de l'API et de la connexion MySQL
import { Controller, Get, ServiceUnavailableException } from '@nestjs/common'
import { DataSource } from 'typeorm'

@Controller('sante')
export class SanteController {
  constructor(private readonly ds: DataSource) {}

  @Get()
  async verifier() {
    try {
      const [r] = await this.ds.query('SELECT VERSION() AS version, DATABASE() AS base')
      return { statut: 'ok', base: r.base, mysql: r.version, heure: new Date().toISOString() }
    } catch (e) {
      throw new ServiceUnavailableException(`Base de données injoignable : ${e instanceof Error ? e.message : e}`)
    }
  }
}
