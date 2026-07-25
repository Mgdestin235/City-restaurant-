const express = require('express');
const pool = require('../db/pool');
const { authentifier, exigerPermission } = require('../middleware/auth');
const asyncHandler = require('../middleware/asyncHandler');

const router = express.Router();
router.use(authentifier, exigerPermission('stock'));

router.get('/', asyncHandler(async (req, res) => {
  const { rows } = await pool.query('SELECT * FROM articles_stock ORDER BY nom');
  res.json(rows);
}));

router.post('/', asyncHandler(async (req, res) => {
  const { nom, unite, qte, seuil } = req.body;
  if (!nom || !unite) return res.status(400).json({ erreur: 'Nom et unité requis' });
  const { rows } = await pool.query(
    'INSERT INTO articles_stock (nom, unite, qte, seuil) VALUES ($1,$2,$3,$4) RETURNING *',
    [nom, unite, qte || 0, seuil || 0]
  );
  res.status(201).json(rows[0]);
}));

router.patch('/:id', asyncHandler(async (req, res) => {
  const { nom, unite, qte, seuil } = req.body;
  const { rows } = await pool.query(
    `UPDATE articles_stock SET nom=COALESCE($1,nom), unite=COALESCE($2,unite),
     qte=COALESCE($3,qte), seuil=COALESCE($4,seuil) WHERE id=$5 RETURNING *`,
    [nom, unite, qte, seuil, req.params.id]
  );
  if (!rows[0]) return res.status(404).json({ erreur: 'Article introuvable' });
  req.app.get('io').emit('stock:maj');
  res.json(rows[0]);
}));

router.delete('/:id', asyncHandler(async (req, res) => {
  await pool.query('DELETE FROM articles_stock WHERE id=$1', [req.params.id]);
  req.app.get('io').emit('stock:maj');
  res.status(204).end();
}));

// Lie un plat à ses ingrédients pour permettre le décrément automatique à la vente.
router.put('/recette/:produitId', exigerPermission('restaurant'), asyncHandler(async (req, res) => {
  const { ingredients } = req.body; // [{ article_id, quantite }]
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query('DELETE FROM recette_ingredients WHERE produit_id=$1', [req.params.produitId]);
    for (const ing of ingredients || []) {
      await client.query(
        'INSERT INTO recette_ingredients (produit_id, article_id, quantite) VALUES ($1,$2,$3)',
        [req.params.produitId, ing.article_id, ing.quantite]
      );
    }
    await client.query('COMMIT');
    res.status(204).end();
  } catch (e) {
    await client.query('ROLLBACK');
    res.status(500).json({ erreur: e.message });
  } finally {
    client.release();
  }
}));

module.exports = router;
