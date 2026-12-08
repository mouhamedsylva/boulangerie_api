import { Module } from '@nestjs/common'
import { APP_GUARD } from '@nestjs/core'
import { TypeOrmModule } from '@nestjs/typeorm'
import { AuthController, AuthService, GardeConnexion } from './auth/auth'
import { optionsBase } from './config'
import { DonneesController, DonneesService } from './donnees/donnees'
import { InventaireController, InventaireService } from './inventaire/inventaire'
import { ParametresController, ParametresService } from './parametres/parametres'
import { CONTROLEURS_COLLECTIONS } from './ressources/controllers'
import { SERVICES_COLLECTIONS } from './ressources/services'
import { SaisiesController, SaisiesService } from './saisies/saisies'
import { SanteController } from './sante/sante'

@Module({
  imports: [TypeOrmModule.forRoot({ ...optionsBase(), migrationsRun: true, retryAttempts: 3 })],
  controllers: [SanteController, AuthController, ParametresController, SaisiesController, ...CONTROLEURS_COLLECTIONS, InventaireController, DonneesController],
  // Garde globale : toutes les routes exigent la connexion (sauf @Public)
  providers: [AuthService, { provide: APP_GUARD, useClass: GardeConnexion }, ParametresService, SaisiesService, ...SERVICES_COLLECTIONS, InventaireService, DonneesService],
})
export class AppModule {}
