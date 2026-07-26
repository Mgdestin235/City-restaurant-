const express = require('express');
const pool = require('../db/pool');
const { authentifier, exigerPermission } = require('../middleware/auth');
const asyncHandler = require('../middleware/asyncHandler');

const router = express.Router();
router.use(authentifier);

// Lecture ouverte à tout utilisateur connecté (nécessaire pour l'en-tête des reçus/factures).
router.get('/', asyncHandler(async (req, res) => {
  const { rows } = await pool.query('SELECT * FROM parametres WHERE id=1');
  res.json(rows[0]);
}));

router.patch('/', exigerPermission('parametres'), asyncHandler(async (req, res) => {
  const { nom, ville, devise, tva, nif, tel } = req.body;
  const { rows } = await pool.query(
    `UPDATE parametres SET nom=COALESCE($1,nom), ville=COALESCE($2,ville), devise=COALESCE($3,devise),
     tva=COALESCE($4,tva), nif=COALESCE($5,nif), tel=COALESCE($6,tel) WHERE id=1 RETURNING *`,
    [nom, ville, devise, tva, nif, tel]
  );
  req.app.get('io').emit('parametres:maj', rows[0]);
  res.json(rows[0]);
}));

module.exports = router;
