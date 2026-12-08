// État de l'API et de la connexion MySQL
import { Controller, Get, ServiceUnavailableException } from '@nestjs/common'
import { DataSource } from 'typeorm'
import { Public } from '../auth/auth'

@Controller('sante')
export class SanteController {
  constructor(private readonly ds: DataSource) {}

  @Public()
  @Get()
  async verifier() {
    try {
      await this.ds.query('SELECT 1')
      return { statut: 'ok', heure: new Date().toISOString() }
    } catch (e) {
      console.error('Santé : base injoignable', e)
      throw new ServiceUnavailableException('Base de données injoignable')
    }
  }
}
