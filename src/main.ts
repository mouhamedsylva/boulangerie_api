import { Logger, ValidationPipe } from '@nestjs/common'
import { NestFactory } from '@nestjs/core'
import { NestExpressApplication } from '@nestjs/platform-express'
import { AppModule } from './app.module'

async function demarrer() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule, { bodyParser: false })
  // Les photos des produits sont envoyées en dataURL : corps jusqu'à 10 Mo
  app.useBodyParser('json', { limit: '10mb' })
  app.setGlobalPrefix('api')
  app.enableCors({ origin: (process.env.FRONT_ORIGINE || 'http://localhost:5173').split(',') })
  // Validation des champs connus ; les champs inconnus sont conservés (colonne extra)
  app.useGlobalPipes(new ValidationPipe({ transform: true, whitelist: false, forbidUnknownValues: false }))
  const port = Number(process.env.PORT || 3000)
  await app.listen(port, '127.0.0.1')
  Logger.log(`API prête sur http://localhost:${port}/api`, 'Boulangerie')
}
demarrer()

