# API Boulangerie (NestJS + MySQL)

Cette API sert de serveur à l'application « Gestion des inventaires » (dossier `../boulangerie`). Elle enregistre toutes les données dans la base MySQL de Laragon.

Le navigateur garde aussi une copie complète des données. L'application continue donc de fonctionner quand l'API est arrêtée, et les modifications en attente sont envoyées dès son retour.

## Démarrer

1. **Laragon** : cliquez sur « Démarrer tout ». MySQL doit tourner sur le port 3306 (root, sans mot de passe par défaut).
2. **Première installation**, dans ce dossier `api/` :
   ```bash
   npm install
   npm run db:creer
   ```
   `db:creer` crée la base `boulangerie` si elle n'existe pas, puis les tables par migration. Ce script ne supprime jamais rien.
3. **Lancer l'API** :
   ```bash
   npm run start:dev
   ```
   Elle répond alors sur http://localhost:3000/api. `npm run build` suivi de `npm run start:prod` donne la version compilée.
4. **Lancer l'application** (`../boulangerie`) avec `npm run dev`. Vite redirige `/api` vers le port 3000.

La configuration se trouve dans `.env` (voir `.env.example`) : `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASS`, `DB_NAME`, `PORT`, `FRONT_ORIGINE`, et pour la connexion `AUTH_SECRET` (facultatif).

**En ligne** (voir `../DEPLOIEMENT.md`) : `HOST=0.0.0.0`, `TRUST_PROXY=true`, `DB_SSL=1` (connexion chiffrée à TiDB Cloud ou à une autre base MySQL en ligne), `NODE_ENV=production` (ajoute l'en-tête HSTS) et `FRONT_ORIGINE` = adresse du site. Avec `FRONT_DIR`, l'API sert aussi le site construit, à la même adresse.

## Tables

| Table | Contenu |
|---|---|
| `parametres` | Nom, adresse, téléphone, code PIN (haché scrypt, jamais renvoyé par l'API) — une ligne |
| `produits` | Catalogue (prix, actif, catégorie, photo, `activite` : boulangerie ou patisserie) |
| `saisies` | Une ligne par jour et par produit : fabriqué, vendu, prix de vente |
| `depenses` | Achats et charges |
| `abonnements` | Abonnements clients |
| `livraisons` + `livraison_lignes` | Bons de livraison et leurs lignes, avec l'historique |
| `ventes` + `vente_lignes` | Tickets de caisse et leurs lignes |
| `comptages` | Comptages de la caisse (« Total de caisse »), une caisse par `activite` |
| `farine` | Farine par jour, en kg (stock commun) : `kg` utilisée par la boulangerie, `kg_patisserie` par la pâtisserie, `restant` en stock (une ligne par jour, id = date ; au moins un des trois) |
| `invendus` | Devenir des pains restants par jour et par produit : jetés, donnés, revendus (prix de revente), transformés |
| `clotures` | Journées clôturées : heure, récapitulatif figé (JSON), note |
| `repas` | Repas du personnel par jour : sommes du petit-déjeuner et du déjeuner (retirées de la vente totale) |
| `wave` | Total reçu par Wave par jour (commun aux deux activités), ajouté aux espèces de la caisse |
| `versements` | Total versé par le propriétaire dans la caisse par jour (pas une vente ; ajouté à l’argent attendu) |
| `decharges` | Décharges : somme remise au propriétaire pour une période (`debut`, `fin`, `date` de remise, `total` de la période, `montant` remis, `reste` en caisse pour note, `signature` en image dataURL, `numero` DEC-AAAAMM-NNN ; `proprietaire`, `remisPar`, `note` dans `extra`) |
| `matieres` | Matières premières : `nom`, `unite` (kg, L, unité…), `prix` d’une unité en FCFA (2 décimales). Les recettes sont dans les produits (`recette` : `rendement`, `ingredients` [{ `matiereId`, `quantite` }], `autresFrais`), colonne `extra` |
| `mouvements_stock` | Stock des matières premières : `date`, `matiereId`, `type` (`achat`, `inventaire` = quantité comptée, `perte`), `quantite` (3 décimales), `prix` d’une unité (achats). La consommation de la production est calculée par l’application à partir des recettes |
| `factures` | Factures des dépenses : `reference` (F-AAAA-NNN), `numero` du fournisseur, `fournisseur`, `date`, `montant`, `depenses` (identifiants couverts), `photos` ([{ `id`, `le`, `taille` }]) |
| `facture_photos` | Images des factures (3 Mo au plus chacune), lues une par une. Elles ne sont **pas** dans `/donnees` ni dans les exports, et restent en base quand la facture est supprimée |
| `journal` | Journal des modifications : `date` du jour concerné, `le` (date-heure), `action` (`cloture`, `reouverture`, `livraison-absente`, `facture`), `details` (motif, chiffres avant/après). Ajout seulement : une entrée existante n’est jamais modifiée, la suppression est refusée (403) |

Les identifiants sont ceux créés par l'application. La colonne `extra` (JSON) conserve tout champ non prévu, pour qu'aucune donnée ne soit perdue.

## Connexion (code PIN)

Toutes les routes exigent d'être connecté, sauf `/sante`, `/auth/etat`, `/auth/connexion` et `/auth/creer`. Sans jeton valide, l'API répond **401**.

- Le code PIN (4 à 6 chiffres) est vérifié **par le serveur**. Il est enregistré haché (scrypt + sel) dans `parametres.pinHash`. Il n'est **jamais renvoyé** par l'API, et ni `PUT /parametres` ni l'import ne le modifient. L'ancien format (SHA-256 calculé par le navigateur) est accepté une fois, puis converti.
- Après un bon code, l'API remet un **jeton signé** valable 12 heures, à envoyer dans l'en-tête `Authorization: Bearer <jeton>`. Le front le garde le temps de l'onglet : le code est redemandé à chaque ouverture.
- **Changer le PIN** invalide tous les jetons : les autres appareils doivent saisir le nouveau code.
- **Essais limités** :
  - par adresse IP : 5 échecs, puis blocage de 1 minute, doublé à chaque nouvel échec, jusqu'à 1 heure ;
  - au total : 30 échecs par heure, toutes adresses confondues.
  Au-delà, l'API répond **429**.
- Derrière un proxy (nginx) sur la même machine, l'adresse réelle du client est lue grâce à `trust proxy`.
- `.env` :
  - `AUTH_SECRET` (facultatif) ajoute un secret à la signature des jetons ; le changer déconnecte tout le monde.
  - `AUTH_DESACTIVEE=1` coupe le contrôle, **uniquement pour le développement, jamais en production**.

| Méthode | Chemin | Rôle |
|---|---|---|
| GET | `/auth/etat` | `{ pinDefini }` : un code PIN existe-t-il ? (public) |
| POST | `/auth/creer` | `{ pin }` → `{ jeton, expire }` : premier code PIN, seulement s'il n'en existe aucun (public) |
| POST | `/auth/connexion` | `{ pin }` → `{ jeton, expire }` (public, essais limités) |
| POST | `/auth/verifier` | `{ pin }` → `{ ok }` : pour rouvrir une journée clôturée (connecté) |
| POST | `/auth/pin` | `{ ancien, nouveau }` → nouveau jeton (connecté) |

## Endpoints (préfixe `/api`)

Dates au format `AAAA-MM-JJ`. Les périodes s'indiquent avec `?debut=&fin=`.

**Général**

| Méthode | Chemin | Rôle |
|---|---|---|
| GET | `/sante` | État de l'API et de MySQL (public, sans détail sur la base) |
| GET | `/donnees` | Toutes les données, au format de l'application |
| GET | `/donnees/etat` | Compteurs par table, derniers jours enregistrés, serveur vide ou non |
| GET | `/donnees/export` | Téléchargement de la sauvegarde JSON |
| POST | `/donnees/import` | Import d'une sauvegarde ou des données du navigateur. Fusion transactionnelle : rien n'est supprimé, pas de doublon, et tout est annulé en cas d'erreur |
| GET | `/parametres` | Paramètres de l'établissement |
| PUT | `/parametres` | Modification des paramètres |
| GET | `/inventaire?debut=&fin=&activite=` | Inventaire calculé : stock = fabriqué − vendu − livraisons dont `depuisBoutique` vaut `true` (les autres sont produites à part), avec les dépenses et le total en caisse. `activite` (`boulangerie` ou `patisserie`, facultatif) limite aux produits et à la caisse de l’activité ; `resultat` vaut alors `null`, car les dépenses sont communes |

**Produits, dépenses, abonnements**

| Méthode | Chemin | Rôle |
|---|---|---|
| GET | `/produits?actif=true` | Liste des produits |
| GET / POST | `/produits/:id`, `/produits` | Lire un produit / créer un produit |
| PUT / DELETE | `/produits/:id` | Créer ou remplacer / supprimer |
| GET | `/depenses?debut=&fin=` | Liste des dépenses |
| GET | `/depenses/total?debut=&fin=` | Total des dépenses |
| GET / POST / PUT / DELETE | `/depenses/:id`, `/depenses` | Même principe que les produits |
| GET / POST / PUT / DELETE | `/abonnements`, `/abonnements/:id` | Même principe que les produits |

**Saisie journalière**

| Méthode | Chemin | Rôle |
|---|---|---|
| GET | `/saisies?debut=&fin=` | Saisies groupées par jour, puis par produit |
| GET | `/saisies/:date` | Saisie d'un jour |
| PUT / DELETE | `/saisies/:date/:produitId` | Enregistrer / supprimer la saisie d'un produit ce jour-là |
| DELETE | `/saisies/:date` | Supprimer la journée |

**Livraisons**

| Méthode | Chemin | Rôle |
|---|---|---|
| GET | `/livraisons?debut=&fin=&statut=&client=` | Liste filtrée |
| GET / POST / PUT / DELETE | `/livraisons/:id`, `/livraisons` | Lire, créer, remplacer, supprimer un bon |
| PATCH | `/livraisons/:id/statut` | Changer le statut : `{ statut, motif? }` |
| GET | `/livraisons/releves?mois=AAAA-MM` | Relevés mensuels par client |
| POST | `/livraisons/releves/encaisser` | Encaisser un relevé : `{ mois, cle }` |

**Caisse**

| Méthode | Chemin | Rôle |
|---|---|---|
| GET | `/ventes?date=` (ou `?debut=&fin=`) | Tickets de caisse |
| GET / POST / PUT / DELETE | `/ventes/:id`, `/ventes` | Lire, créer, remplacer, supprimer un ticket |
| PATCH | `/ventes/:id/annuler` | Annuler un ticket |
| GET | `/comptages?date=` (ou `?debut=&fin=`) | Comptages de caisse |
| GET | `/comptages/total?debut=&fin=&activite=` | Total en caisse : dernier comptage de chaque jour et de chaque activité, additionnés |
| POST / PUT / DELETE | `/comptages`, `/comptages/:id` | Créer, remplacer, supprimer un comptage |

**Farine**

| Méthode | Chemin | Rôle |
|---|---|---|
| GET | `/farine?debut=&fin=` | Farine utilisée par jour |
| GET | `/farine/total?debut=&fin=&activite=` | Kilos utilisés sur la période (boulangerie, pâtisserie ou les deux) + farine restante au dernier jour renseigné (`restant`, `dateRestant`) |
| GET / PUT / DELETE | `/farine/:date` | Lire, enregistrer (`{ date, kg?, kgPatisserie?, restant? }`), supprimer la farine d’un jour |
| POST | `/farine` | Créer la saisie d’un jour |

**Invendus et pertes** (id = `AAAA-MM-JJ_produitId`, date = jour de fabrication)

| Méthode | Chemin | Rôle |
|---|---|---|
| GET | `/invendus?debut=&fin=` ou `?date=` | Invendus par jour et par produit (`jete`, `donne`, `revendu`, `transforme`, `prixRevente`) |
| GET | `/invendus/total?debut=&fin=` | Totaux par destination sur la période |
| GET / PUT / DELETE | `/invendus/:id` | Lire, enregistrer, supprimer |
| POST | `/invendus` | Créer (id calculé si absent) |

Les pains revendus sont comptés dans les ventes du **lendemain** (`/inventaire` : `revendu`, `montantRevente`), au prix de revente (sinon au prix du produit).

**Repas du personnel** (id = date ; sommes en FCFA, facultatives)

| Méthode | Chemin | Rôle |
|---|---|---|
| GET | `/repas?debut=&fin=` | Sommes prises par jour (`petitDejeuner`, `dejeuner`) |
| GET | `/repas/total?debut=&fin=` | Totaux de la période |
| GET / PUT / DELETE | `/repas/:date` | Lire, enregistrer (au moins une des deux sommes), supprimer |
| POST | `/repas` | Créer |

Ces sommes sont retirées de la vente totale : dans `/inventaire`, `total.montant` est net, `total.montantBrut` est la somme des produits et `total.repas` le montant retiré.

**Paiements Wave** (id = date ; total FCFA du jour, commun aux deux activités)

| Méthode | Chemin | Rôle |
|---|---|---|
| GET | `/wave?debut=&fin=` | Total reçu par jour (`montant`) |
| GET | `/wave/total?debut=&fin=` | Total de la période |
| GET / PUT / DELETE | `/wave/:date` | Lire, enregistrer (`montant` ≥ 0), supprimer |
| POST | `/wave` | Créer |

Dans `/inventaire` (sans `activite`), `wave.total` est le total reçu par Wave et `encaisse` = espèces comptées + Wave.

**Versements du propriétaire** (id = date ; total FCFA mis dans la caisse, pas une vente)

| Méthode | Chemin | Rôle |
|---|---|---|
| GET | `/versements?debut=&fin=` | Total versé par jour (`montant`) |
| GET | `/versements/total?debut=&fin=` | Total de la période |
| GET / PUT / DELETE | `/versements/:date` | Lire, enregistrer (`montant` ≥ 0), supprimer |
| POST | `/versements` | Créer |
| GET | `/decharges?debut=&fin=` | Décharges (filtrées sur la date de remise) |
| GET / PUT / DELETE | `/decharges/:id` | Lire, enregistrer (`debut` ≤ `fin`, `total` et `montant` ≥ 0, signature image), supprimer |
| POST | `/decharges` | Créer |
| GET | `/matieres` | Matières premières |
| GET / PUT / DELETE | `/matieres/:id` | Lire, enregistrer (`nom`, `unite`, `prix` ≥ 0), supprimer |
| POST | `/matieres` | Créer |
| GET | `/mouvements?debut=&fin=` | Mouvements de stock des matières premières |
| GET / PUT / DELETE | `/mouvements/:id` | Lire, enregistrer (`type` achat / inventaire / perte, `quantite` ≥ 0), supprimer |
| POST | `/mouvements` | Créer |
| GET | `/factures?debut=&fin=` | Factures des dépenses |
| GET / PUT / DELETE | `/factures/:id` | Lire, enregistrer (`fournisseur`, `date`, `montant` ≥ 0), supprimer (les photos restent) |
| POST | `/factures` | Créer |
| POST | `/factures/:id/photos` | Ajouter une photo (`{ id, image }`, image en dataURL JPG, PNG ou WebP) |
| GET | `/factures/:id/photos/:photo` | Lire une photo |
| GET | `/journal?debut=&fin=` | Journal des modifications (filtré sur le jour concerné) |
| GET / PUT | `/journal/:id` | Lire, ajouter une entrée (si l’entrée existe déjà, elle est renvoyée sans changement) |
| POST | `/journal` | Ajouter une entrée |
| DELETE | `/journal/:id` | Refusé (403) : le journal ne s’efface pas |

Dans `/inventaire` (sans `activite`), `versements.total` donne le total de la période.

**Clôtures de journée** (id = date)

| Méthode | Chemin | Rôle |
|---|---|---|
| GET | `/clotures?debut=&fin=` | Journées clôturées, avec le récapitulatif figé (`recap`) |
| GET / PUT | `/clotures/:date` | Lire, enregistrer une clôture (`{ date, le, recap, note? }`) |
| DELETE | `/clotures/:date` | Rouvrir la journée |

Le verrouillage des journées clôturées est appliqué par l’application. Les destinataires des rapports WhatsApp sont rangés dans `/parametres` (`destinataires`, `rapportsEnvoyes`).

Remarques :
- Les quantités vendues en caisse sont écrites dans `/saisies` par l'application. Les endpoints `/ventes` enregistrent seulement les tickets, ce qui évite de compter deux fois.
- Réponses en cas d'erreur : 400 pour une donnée invalide, 404 pour un élément introuvable, 409 pour une création en double.

## Sauvegarde et restauration

- **Exporter** : `GET /api/donnees/export`, ou bouton **Exporter** dans Paramètres.
- **Réimporter un fichier**, l'API étant démarrée :
  ```bash
  npm run import:fichier -- ../sauvegardes/sauvegarde_recuperee_2026-12-04_1000.json
  ```
- **Copie de la base** : depuis HeidiSQL (dans Laragon), ou avec `mysqldump -uroot boulangerie > boulangerie.sql`.
