const express = require('express');
const pool = require('../db/pool');
const { authentifier, exigerPermission } = require('../middleware/auth');
const asyncHandler = require('../middleware/asyncHandler');

const router = express.Router();
router.use(authentifier);

// Tableau de bord : accessible à qui a la permission "dashboard" ; rapports détaillés : permission "rapports".

router.get('/dashboard', exigerPermission('dashboard'), asyncHandler(async (req, res) => {
  const [{ rows: jour }, { rows: enCours }, { rows: topPlats }, { rows: parServeur }] = await Promise.all([
    pool.query(`SELECT COALESCE(SUM(total),0) AS recette, COUNT(*)::int AS n
                FROM commandes WHERE paye AND statut != 'annulee' AND creee_le::date = now()::date`),
    pool.query(`SELECT statut, COUNT(*)::int AS n FROM commandes
                WHERE statut IN ('attente','prepa','prete') GROUP BY statut`),
    pool.query(`SELECT ci.nom, SUM(ci.qte)::int AS qte, SUM(ci.qte*ci.prix) AS recette
                FROM commande_items ci JOIN commandes c ON c.id=ci.commande_id
                WHERE c.creee_le::date = now()::date AND c.statut != 'annulee'
                GROUP BY ci.nom ORDER BY qte DESC LIMIT 8`),
    pool.query(`SELECT u.nom, COALESCE(SUM(c.total),0) AS total, COUNT(*)::int AS n
                FROM commandes c JOIN utilisateurs u ON u.id=c.serveur_id
                WHERE c.paye AND c.creee_le::date = now()::date
                GROUP BY u.nom ORDER BY total DESC`),
  ]);
  res.json({
    recetteDuJour: Number(jour[0].recette), commandesDuJour: jour[0].n,
    enCours: Object.fromEntries(enCours.map((r) => [r.statut, r.n])),
    topPlats, ventesParServeur: parServeur,
  });
}));

// Ventes sur une période (jour/mois/année) — ?periode=jour|mois|annee&date=2026-07-25
router.get('/ventes', exigerPermission('rapports'), asyncHandler(async (req, res) => {
  const periode = ['jour', 'mois', 'annee'].includes(req.query.periode) ? req.query.periode : 'jour';
  const trunc = { jour: 'day', mois: 'month', annee: 'year' }[periode];
  const { rows } = await pool.query(
    `SELECT date_trunc($1, creee_le) AS periode, COALESCE(SUM(total),0) AS recette, COUNT(*)::int AS n
     FROM commandes WHERE paye AND statut != 'annulee'
     GROUP BY 1 ORDER BY 1 DESC LIMIT 366`,
    [trunc]
  );
  res.json(rows);
}));

router.get('/produits-vendus', exigerPermission('rapports'), asyncHandler(async (req, res) => {
  const { rows } = await pool.query(
    `SELECT ci.nom, SUM(ci.qte)::int AS qte, SUM(ci.qte*ci.prix) AS recette
     FROM commande_items ci JOIN commandes c ON c.id=ci.commande_id
     WHERE c.statut != 'annulee' GROUP BY ci.nom ORDER BY recette DESC LIMIT 50`
  );
  res.json(rows);
}));

router.get('/caisse', exigerPermission('rapports'), asyncHandler(async (req, res) => {
  const { rows } = await pool.query(
    `SELECT mode_paiement, COALESCE(SUM(total),0) AS total, COUNT(*)::int AS n
     FROM commandes WHERE paye GROUP BY mode_paiement`
  );
  res.json(rows);
}));

router.get('/stock', exigerPermission('rapports'), asyncHandler(async (req, res) => {
  const { rows } = await pool.query(`SELECT * FROM articles_stock WHERE qte <= seuil ORDER BY nom`);
  res.json(rows);
}));

// Export CSV (ouvrable dans Excel) — le PDF se génère côté client à partir de ces mêmes données.
router.get('/export.csv', exigerPermission('rapports'), asyncHandler(async (req, res) => {
  const { rows } = await pool.query(
    `SELECT numero, type, statut, paye, mode_paiement, total, creee_le FROM commandes ORDER BY creee_le DESC LIMIT 5000`
  );
  const entetes = 'numero;type;statut;paye;mode_paiement;total;date\n';
  const corps = rows.map((r) => [r.numero, r.type, r.statut, r.paye ? 'oui' : 'non', r.mode_paiement || '', r.total, r.creee_le.toISOString()].join(';')).join('\n');
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="ventes.csv"');
  res.send('﻿' + entetes + corps);
}));

module.exports = router;
