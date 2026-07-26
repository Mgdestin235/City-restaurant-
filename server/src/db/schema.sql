-- Schéma CITY RESTAURANT — base de données partagée (PostgreSQL)

CREATE TABLE IF NOT EXISTS utilisateurs (
  id            SERIAL PRIMARY KEY,
  nom           TEXT NOT NULL,
  identifiant   TEXT NOT NULL UNIQUE,
  mot_de_passe  TEXT NOT NULL,               -- haché (bcrypt)
  role          TEXT NOT NULL CHECK (role IN ('admin','caissier','serveur','cuisinier')),
  permissions   JSONB NOT NULL DEFAULT '{}', -- surcharges fines par module, en plus du rôle
  actif         BOOLEAN NOT NULL DEFAULT true,
  cree_le       TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS categories (
  id      SERIAL PRIMARY KEY,
  nom     TEXT NOT NULL,
  image   TEXT,
  ordre   INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS produits (
  id          SERIAL PRIMARY KEY,
  categorie_id INTEGER REFERENCES categories(id) ON DELETE SET NULL,
  nom         TEXT NOT NULL,
  prix        NUMERIC(10,2) NOT NULL,
  disponible  BOOLEAN NOT NULL DEFAULT true,
  image       TEXT
);

CREATE TABLE IF NOT EXISTS tables_salle (
  id      SERIAL PRIMARY KEY,
  nom     TEXT NOT NULL,
  zone    TEXT NOT NULL CHECK (zone IN ('interieur','terrasse','vip')),
  etat    TEXT NOT NULL DEFAULT 'libre' CHECK (etat IN ('libre','occupee','reservee','nettoyage'))
);

CREATE TABLE IF NOT EXISTS articles_stock (
  id      SERIAL PRIMARY KEY,
  nom     TEXT NOT NULL,
  unite   TEXT NOT NULL,
  qte     NUMERIC(10,2) NOT NULL DEFAULT 0,
  seuil   NUMERIC(10,2) NOT NULL DEFAULT 0
);

-- Lien plat -> ingrédients consommés, pour le décrément automatique du stock à la vente
CREATE TABLE IF NOT EXISTS recette_ingredients (
  produit_id INTEGER NOT NULL REFERENCES produits(id) ON DELETE CASCADE,
  article_id INTEGER NOT NULL REFERENCES articles_stock(id) ON DELETE CASCADE,
  quantite   NUMERIC(10,2) NOT NULL,
  PRIMARY KEY (produit_id, article_id)
);

CREATE TABLE IF NOT EXISTS commandes (
  id            SERIAL PRIMARY KEY,
  numero        TEXT NOT NULL,
  type          TEXT NOT NULL CHECK (type IN ('surplace','emporter','livraison')),
  table_id      INTEGER REFERENCES tables_salle(id) ON DELETE SET NULL,
  serveur_id    INTEGER REFERENCES utilisateurs(id) ON DELETE SET NULL,
  statut        TEXT NOT NULL DEFAULT 'attente' CHECK (statut IN ('attente','prepa','prete','servie','annulee')),
  paye          BOOLEAN NOT NULL DEFAULT false,
  mode_paiement TEXT,
  total         NUMERIC(10,2) NOT NULL DEFAULT 0,
  creee_le      TIMESTAMPTZ NOT NULL DEFAULT now(),
  maj_le        TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS commande_items (
  id          SERIAL PRIMARY KEY,
  commande_id INTEGER NOT NULL REFERENCES commandes(id) ON DELETE CASCADE,
  produit_id  INTEGER REFERENCES produits(id) ON DELETE SET NULL,
  nom         TEXT NOT NULL,   -- copié au moment de la commande (historique stable même si le menu change)
  prix        NUMERIC(10,2) NOT NULL,
  qte         INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS factures (
  id          SERIAL PRIMARY KEY,
  numero      TEXT NOT NULL UNIQUE,
  commande_id INTEGER REFERENCES commandes(id) ON DELETE SET NULL,
  client_nom  TEXT NOT NULL,
  client_nif  TEXT,
  client_tel  TEXT,
  total       NUMERIC(10,2) NOT NULL,
  creee_le    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS journal (
  id           SERIAL PRIMARY KEY,
  utilisateur_id INTEGER REFERENCES utilisateurs(id) ON DELETE SET NULL,
  action       TEXT NOT NULL,
  horodatage   TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Paramètres du restaurant : une seule ligne, partagée par tous les appareils.
CREATE TABLE IF NOT EXISTS parametres (
  id      INTEGER PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  nom     TEXT NOT NULL DEFAULT 'CITY RESTAURANT',
  ville   TEXT NOT NULL DEFAULT '',
  devise  TEXT NOT NULL DEFAULT 'FCFA',
  tva     NUMERIC(5,2) NOT NULL DEFAULT 18,
  nif     TEXT NOT NULL DEFAULT '',
  tel     TEXT NOT NULL DEFAULT ''
);
INSERT INTO parametres (id) VALUES (1) ON CONFLICT (id) DO NOTHING;

CREATE INDEX IF NOT EXISTS idx_commandes_statut ON commandes(statut);
CREATE INDEX IF NOT EXISTS idx_commandes_date ON commandes(creee_le);
CREATE INDEX IF NOT EXISTS idx_journal_date ON journal(horodatage);
