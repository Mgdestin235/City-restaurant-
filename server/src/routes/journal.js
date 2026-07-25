const express = require('express');
const pool = require('../db/pool');
const { authentifier, exigerPermission } = require('../middleware/auth');
const asyncHandler = require('../middleware/asyncHandler');

const router = express.Router();
router.use(authentifier, exigerPermission('securite'));

// ?periode=jour|semaine|mois
router.get('/', asyncHandler(async (req, res) => {
  const intervalle = { jour: '1 day', semaine: '7 days', mois: '30 days' }[req.query.periode] || '1 day';
  const { rows } = await pool.query(
    `SELECT j.*, u.nom AS utilisateur_nom FROM journal j LEFT JOIN utilisateurs u ON u.id=j.utilisateur_id
     WHERE j.horodatage >= now() - $1::interval ORDER BY j.horodatage DESC LIMIT 1000`,
    [intervalle]
  );
  res.json(rows);
}));

module.exports = router;
