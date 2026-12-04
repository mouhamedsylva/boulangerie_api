// Crée la base MySQL (si elle n'existe pas) en utf8mb4. Ne supprime jamais rien.
import 'dotenv/config'
import { createConnection } from 'mysql2/promise'

async function creer() {
  const nom = process.env.DB_NAME || 'boulangerie'
  if (!/^[A-Za-z0-9_]+$/.test(nom)) throw new Error(`Nom de base invalide : ${nom}`)
  const c = await createConnection({
    host: process.env.DB_HOST || '127.0.0.1',
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASS || '',
  })
  await c.query(`CREATE DATABASE IF NOT EXISTS \`${nom}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`)
  console.log(`Base « ${nom} » prête.`)
  await c.end()
}

creer().catch((e) => {
  console.error('Impossible de créer la base :', e.message)
  console.error('Vérifiez que MySQL est démarré dans Laragon.')
  process.exit(1)
})
