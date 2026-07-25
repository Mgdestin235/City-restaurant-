# CITY RESTAURANT — Logiciel de gestion (MVP)

Application web de gestion pour **CITY RESTAURANT** (N'Djamena, Tchad).
Un seul fichier `index.html`, aucun serveur requis : ouvrez-le dans un navigateur et c'est prêt.

## Modules

- **Tableau de bord** — recettes du jour, commandes en cours, panier moyen, meilleures ventes, alertes de stock
- **Caisse (POS)** — interface tactile, sur place / à emporter / livraison, paiement espèces (calcul de la monnaie), Mobile Money et carte, reçu imprimable
- **Commandes** — suivi cuisine : en attente → en préparation → prête → terminée
- **Tables** — plan des tables libre/occupée, commande directe depuis une table
- **Menu** — catégories avec images et plats avec prix en FCFA, disponibilité
- **Stock** — quantités, seuils d'alerte, ajustements rapides
- **Factures** — numérotation automatique (FACT-AAAA-NNN), TVA 18 %, montant en toutes lettres, impression format ticket 72 mm (imprimantes thermiques 80 mm)
- **Rapports** — recettes sur 7 jours, répartition par mode de paiement, export CSV
- **Paramètres** — identité du restaurant, NIF, TVA, nombre de tables, sauvegarde/restauration JSON

## Installer comme une application (recommandé)

1. Ouvrir **https://mgdestin235.github.io/City-restaurant-/** dans Chrome.
2. Cliquer sur l'icône **« Installer »** dans la barre d'adresse (ou menu ⋮ → *Installer CITY RESTAURANT*).
3. L'application s'installe avec sa propre icône et sa propre fenêtre, **fonctionne même sans internet**, et se met à jour automatiquement à chaque nouvelle version publiée ici.

Sur téléphone/tablette Android : menu ⋮ → **« Ajouter à l'écran d'accueil »**.

## Utilisation sans internet (alternative)

1. Télécharger `index.html` et l'ouvrir dans un navigateur moderne (Chrome, Edge, Firefox).
2. Les données sont enregistrées localement dans le navigateur de l'appareil (localStorage).
3. Faire des sauvegardes régulières via **Paramètres → Sauvegarde chiffrée**.

## Sécurité

- Verrouillage par code secret (haché PBKDF2-SHA-256, jamais stocké en clair)
- Blocage progressif après 5 échecs de connexion
- Profils **Administrateur** (accès complet) et **Caissier** (caisse, commandes, tables uniquement)
- Verrouillage automatique après 10 minutes d'inactivité
- Journal d'activité des actions sensibles (annulations, suppressions, changements de prix…)
- Sauvegardes chiffrées AES-256-GCM
- Politique CSP interdisant toute connexion sortante (anti-exfiltration)

> ⚠️ Version mono-poste : chaque appareil a ses propres données. La version
> multi-postes (caisse + cuisine + gérant synchronisés) nécessitera un serveur
> et une base de données (Next.js + NestJS + PostgreSQL, prévue en phase 2).

## Licence

Projet privé — tous droits réservés CITY RESTAURANT et au developpeur de ce logiciel
