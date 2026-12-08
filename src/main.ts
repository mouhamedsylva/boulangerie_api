import { Logger, ValidationPipe } from '@nestjs/common'
import { NestFactory } from '@nestjs/core'
import { NestExpressApplication } from '@nestjs/platform-express'
import type { NextFunction, Request, Response } from 'express'
import { existsSync } from 'fs'
import { join, resolve } from 'path'
import { AppModule } from './app.module'

// « trust proxy » d'Express : 'loopback' (proxy sur la même machine), un nombre de relais, ou true
function confianceProxy(v: string | undefined): boolean | number | string {
  if (!v) return 'loopback'
  if (v === 'true') return true
  if (/^\d+$/.test(v)) return Number(v)
  return v
}

async function demarrer() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule, { bodyParser: false })
  // Les photos des produits sont envoyées en dataURL : corps jusqu'à 10 Mo
  app.useBodyParser('json', { limit: '10mb' })
  app.setGlobalPrefix('api')
  // Adresse IP réelle du client (limitation des essais de PIN) derrière le proxy de l'hébergeur
  app.set('trust proxy', confianceProxy(process.env.TRUST_PROXY))
  app.disable('x-powered-by')
  if (process.env.AUTH_DESACTIVEE === '1') Logger.warn('Connexion DÉSACTIVÉE (AUTH_DESACTIVEE=1) : à ne jamais utiliser en production', 'Boulangerie')

  // En-têtes de sécurité (toutes les réponses)
  app.use((_req: Request, res: Response, next: NextFunction) => {
    res.setHeader('X-Content-Type-Options', 'nosniff')
    res.setHeader('X-Frame-Options', 'DENY')
    res.setHeader('Referrer-Policy', 'same-origin')
    if (process.env.NODE_ENV === 'production') res.setHeader('Strict-Transport-Security', 'max-age=15552000')
    next()
  })

  // Hébergement en ligne : l'API sert aussi le site (même adresse, pas de CORS).
  // FRONT_DIR = dossier du site construit (boulangerie/dist)
  const dossierSite = process.env.FRONT_DIR ? resolve(process.env.FRONT_DIR) : null
  if (dossierSite && existsSync(join(dossierSite, 'index.html'))) {
    // Fichiers avec empreinte (assets/) : cache long ; index.html : toujours relu
    app.useStaticAssets(dossierSite, {
      index: false,
      setHeaders: (res, chemin) => {
        res.setHeader('Cache-Control', /[\\/]assets[\\/]/.test(chemin) ? 'public, max-age=31536000, immutable' : 'no-cache')
      },
    })
    const index = join(dossierSite, 'index.html')
    app.use((req: Request, res: Response, next: NextFunction) => {
      if (req.method !== 'GET' || req.path.startsWith('/api')) return next()
      res.setHeader('Cache-Control', 'no-cache')
      res.sendFile(index)
    })
    Logger.log(`Site servi depuis ${dossierSite}`, 'Boulangerie')
  } else if (process.env.FRONT_ORIGINE) {
    // Développement : le site tourne à part (Vite)
    app.enableCors({ origin: process.env.FRONT_ORIGINE.split(',') })
  } else {
    app.enableCors({ origin: ['http://localhost:5173'] })
  }

  // Validation des champs connus ; les champs inconnus sont conservés (colonne extra)
  app.useGlobalPipes(new ValidationPipe({ transform: true, whitelist: false, forbidUnknownValues: false }))
  const port = Number(process.env.PORT || 3000)
  // HOST=0.0.0.0 chez l'hébergeur ; par défaut, seulement cet ordinateur
  const hote = process.env.HOST || '127.0.0.1'
  await app.listen(port, hote)
  Logger.log(`API prête sur http://${hote === '0.0.0.0' ? 'localhost' : hote}:${port}/api`, 'Boulangerie')
}
demarrer()
