# CITY RESTAURANT — Logiciel de gestion (MVP)

Application web de gestion pour **CITY RESTAURANT** (N'Djamena, Tchad).
Un seul fichier `index.html`, aucun serveur requis : ouvrez-le dans un navigateur et c'est prêt.

## Modules

- **Tableau de bord** — recettes du jour, commandes en cours, panier moyen, meilleures ventes, alertes de stock
- **Caisse (POS)** — interface tactile, sur place / à emporter / livraison, paiement espèces (calcul de la monnaie), Mobile Money et carte, reçu imprimable
- **Commandes** — suivi cuisine : en attente → en préparation → prête → terminée
- **Tables** — plan des tables libre/occupée, commande directe depuis une table
- **Menu** — catégories et plats avec prix en FCFA, disponibilité
- **Stock** — quantités, seuils d'alerte, ajustements rapides
- **Factures** — numérotation automatique (FACT-AAAA-NNN), TVA 18 %, montant en toutes lettres, impression A4
- **Rapports** — recettes sur 7 jours, répartition par mode de paiement, export CSV
- **Paramètres** — identité du restaurant, NIF, TVA, nombre de tables, sauvegarde/restauration JSON

## Utilisation

1. Ouvrir `index.html` dans un navigateur moderne (Chrome, Edge, Firefox).
2. Les données sont enregistrées localement dans le navigateur de l'appareil (localStorage).
3. Faire des sauvegardes régulières via **Paramètres → Télécharger une sauvegarde (JSON)**.

> ⚠️ Version mono-poste : chaque appareil a ses propres données. La version
> multi-postes (caisse + cuisine + gérant synchronisés) nécessitera un serveur
> et une base de données (Next.js + NestJS + PostgreSQL, prévue en phase 2).

## Licence

Projet privé — tous droits réservés CITY RESTAURANT.
