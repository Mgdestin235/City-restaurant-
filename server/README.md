# CITY RESTAURANT — API (base de données partagée)

API + serveur temps réel (Socket.IO) permettant à la caisse, aux serveurs et à la
cuisine de travailler sur **une seule et même base de données**, avec transmission
immédiate des commandes en cuisine et notification de la serveuse quand un plat
est prêt.

## Pile technique

- **Node.js + Express** — API REST
- **Socket.IO** — temps réel (nouvelle commande → cuisine, plat prêt → serveur)
- **PostgreSQL** — base de données partagée
- **JWT + bcrypt** — authentification et gestion des rôles (RBAC)

## Déploiement sur Railway (recommandé — le plus simple)

1. Créer un compte sur [railway.app](https://railway.app) et connecter votre GitHub.
2. **New Project → Deploy from GitHub repo** → choisir `Mgdestin235/City-restaurant-`.
3. Dans les paramètres du service créé, définir le **répertoire racine** (*Root Directory*) sur `server`.
4. **+ New → Database → PostgreSQL** dans le même projet Railway : il génère automatiquement
   une variable `DATABASE_URL` que vous rattachez au service API (onglet *Variables* → *Add Reference*).
5. Ajouter les variables d'environnement du service API (onglet *Variables*) :
   - `JWT_SECRET` — une longue chaîne aléatoire (ex. générée avec `openssl rand -hex 32`)
   - `CORS_ORIGIN` — `*` pour commencer, à restreindre plus tard à vos domaines
6. Une fois déployé, ouvrir le **Shell** Railway du service (ou lancer une commande "one-off")
   et exécuter :
   ```bash
   npm run migrate
   ```
   Cela crée les tables et un premier compte administrateur (identifiant `admin`,
   code affiché dans les logs — à changer immédiatement).
7. Railway fournit une URL publique (ex. `https://city-restaurant-api.up.railway.app`) :
   c'est cette adresse que l'application (PC, téléphones, tablettes) utilisera pour se connecter.

## Déploiement sur Render (alternative)

Même principe : *New Web Service* pointant sur ce dépôt avec *Root Directory* = `server`,
commande de build `npm install`, commande de démarrage `npm start`, plus une base
*PostgreSQL* Render à créer séparément et à relier via `DATABASE_URL`.

## En local (développement / test)

```bash
cd server
cp .env.example .env    # puis renseigner DATABASE_URL d'un Postgres local ou distant
npm install
npm run migrate
npm start
```

## Ce qui reste à faire côté application

Le fichier `index.html` actuel (caisse/commandes/menu/stock) lit et écrit encore
dans le stockage local du navigateur. La prochaine étape est de le faire parler
à cette API (URL du serveur + jeton de connexion) pour que tous les appareils
partagent réellement les mêmes données — c'est un chantier à part, module par
module (authentification d'abord, puis menu, tables, commandes, stock, rapports).
