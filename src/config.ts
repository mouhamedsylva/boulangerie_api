// Connexion MySQL partagée par l'application et la CLI des migrations
import 'dotenv/config'
import { DataSourceOptions } from 'typeorm'
import { ENTITES } from './entites'

export const optionsBase = (): DataSourceOptions => ({
  type: 'mysql',
  host: process.env.DB_HOST || '127.0.0.1',
  port: Number(process.env.DB_PORT || 3306),
  username: process.env.DB_USER || 'root',
  password: process.env.DB_PASS || '',
  database: process.env.DB_NAME || 'boulangerie',
  charset: 'utf8mb4_unicode_ci',
  // Base en ligne (TiDB Cloud…) : connexion chiffrée obligatoire, certificat vérifié
  ...(process.env.DB_SSL === '1' ? { ssl: { minVersion: 'TLSv1.2', rejectUnauthorized: true } } : {}),
  // Dates renvoyées en texte AAAA-MM-JJ (pas de décalage de fuseau horaire)
  dateStrings: true,
  entities: ENTITES,
  migrations: [__dirname + '/migrations/*.{ts,js}'],
  // Jamais de modification automatique du schéma : uniquement par migration
  synchronize: false,
  migrationsRun: false,
})
