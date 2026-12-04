// Importe un fichier de sauvegarde JSON (export de l'application) dans la base,
// via l'API qui doit être démarrée. Fusion : rien n'est supprimé, relançable sans doublon.
//   npm run import:fichier -- ../sauvegardes/sauvegarde_boulangerie_2026-12-04.json
import 'dotenv/config'
import { readFileSync } from 'fs'

async function importer() {
  const fichier = process.argv[2]
  if (!fichier) throw new Error('Indiquez le fichier : npm run import:fichier -- chemin/vers/sauvegarde.json')
  const donnees = JSON.parse(readFileSync(fichier, 'utf8'))
  const url = `http://127.0.0.1:${process.env.PORT || 3000}/api/donnees/import`
  const res = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(donnees) })
  const r = await res.json()
  if (!res.ok) throw new Error(r.message || `Erreur ${res.status}`)
  console.log('Reçu   :', r.recu)
  console.log('En base :', r.enBase)
}

importer().catch((e) => {
  console.error('Import impossible :', e.message)
  console.error("Vérifiez que l'API est démarrée (npm run start:dev).")
  process.exit(1)
})
