const express = require('express');
const pool = require('../db/pool');
const { authentifier, exigerPermission } = require('../middleware/auth');
const asyncHandler = require('../middleware/asyncHandler');

const router = express.Router();
router.use(authentifier, exigerPermission('tables'));

router.get('/', asyncHandler(async (req, res) => {
  const { rows } = await pool.query('SELECT * FROM tables_salle ORDER BY zone, nom');
  res.json(rows);
}));

router.post('/', asyncHandler(async (req, res) => {
  const { nom, zone } = req.body;
  if (!nom || !['interieur', 'terrasse', 'vip'].includes(zone)) return res.status(400).json({ erreur: 'Nom et zone (interieur/terrasse/vip) requis' });
  const { rows } = await pool.query('INSERT INTO tables_salle (nom, zone) VALUES ($1,$2) RETURNING *', [nom, zone]);
  res.status(201).json(rows[0]);
}));

router.patch('/:id/etat', asyncHandler(async (req, res) => {
  const { etat } = req.body;
  if (!['libre', 'occupee', 'reservee', 'nettoyage'].includes(etat)) return res.status(400).json({ erreur: 'État invalide' });
  const { rows } = await pool.query('UPDATE tables_salle SET etat=$1 WHERE id=$2 RETURNING *', [etat, req.params.id]);
  if (!rows[0]) return res.status(404).json({ erreur: 'Table introuvable' });
  req.app.get('io').emit('table:maj', rows[0]);
  res.json(rows[0]);
}));

router.delete('/:id', asyncHandler(async (req, res) => {
  await pool.query('DELETE FROM tables_salle WHERE id=$1', [req.params.id]);
  res.status(204).end();
}));

module.exports = router;
