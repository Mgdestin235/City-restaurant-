const express = require('express');
const pool = require('../db/pool');
const { authentifier, exigerPermission } = require('../middleware/auth');
const asyncHandler = require('../middleware/asyncHandler');

const router = express.Router();
router.use(authentifier);

// Lecture du menu : accessible à tous les rôles connectés (caissier/serveur en ont besoin pour commander).
router.get('/categories', asyncHandler(async (req, res) => {
  const { rows } = await pool.query('SELECT * FROM categories ORDER BY ordre, nom');
  res.json(rows);
}));
router.get('/produits', asyncHandler(async (req, res) => {
  const { rows } = await pool.query('SELECT * FROM produits ORDER BY nom');
  res.json(rows);
}));

// Écriture : réservée au module "restaurant" (admin par défaut).
router.post('/categories', exigerPermission('restaurant'), asyncHandler(async (req, res) => {
  const { nom, image, ordre } = req.body;
  if (!nom) return res.status(400).json({ erreur: 'Nom requis' });
  const { rows } = await pool.query('INSERT INTO categories (nom, image, ordre) VALUES ($1,$2,$3) RETURNING *', [nom, image || null, ordre || 0]);
  res.status(201).json(rows[0]);
}));
router.patch('/categories/:id', exigerPermission('restaurant'), asyncHandler(async (req, res) => {
  const { nom, image, ordre } = req.body;
  const { rows } = await pool.query(
    'UPDATE categories SET nom=COALESCE($1,nom), image=COALESCE($2,image), ordre=COALESCE($3,ordre) WHERE id=$4 RETURNING *',
    [nom, image, ordre, req.params.id]
  );
  if (!rows[0]) return res.status(404).json({ erreur: 'Catégorie introuvable' });
  res.json(rows[0]);
}));
router.delete('/categories/:id', exigerPermission('restaurant'), asyncHandler(async (req, res) => {
  await pool.query('DELETE FROM categories WHERE id=$1', [req.params.id]);
  res.status(204).end();
}));

router.post('/produits', exigerPermission('restaurant'), asyncHandler(async (req, res) => {
  const { categorie_id, nom, prix, disponible, image } = req.body;
  if (!nom || prix == null) return res.status(400).json({ erreur: 'Nom et prix requis' });
  const { rows } = await pool.query(
    'INSERT INTO produits (categorie_id, nom, prix, disponible, image) VALUES ($1,$2,$3,$4,$5) RETURNING *',
    [categorie_id || null, nom, prix, disponible !== false, image || null]
  );
  res.status(201).json(rows[0]);
}));
router.patch('/produits/:id', exigerPermission('restaurant'), asyncHandler(async (req, res) => {
  const { categorie_id, nom, prix, disponible, image } = req.body;
  const { rows } = await pool.query(
    `UPDATE produits SET categorie_id=COALESCE($1,categorie_id), nom=COALESCE($2,nom), prix=COALESCE($3,prix),
     disponible=COALESCE($4,disponible), image=COALESCE($5,image) WHERE id=$6 RETURNING *`,
    [categorie_id, nom, prix, disponible, image, req.params.id]
  );
  if (!rows[0]) return res.status(404).json({ erreur: 'Plat introuvable' });
  res.json(rows[0]);
}));
router.delete('/produits/:id', exigerPermission('restaurant'), asyncHandler(async (req, res) => {
  await pool.query('DELETE FROM produits WHERE id=$1', [req.params.id]);
  res.status(204).end();
}));

module.exports = router;
