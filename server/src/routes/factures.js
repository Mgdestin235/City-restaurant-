const express = require('express');
const pool = require('../db/pool');
const { authentifier, permissionsEffectives } = require('../middleware/auth');
const asyncHandler = require('../middleware/asyncHandler');

const router = express.Router();
router.use(authentifier);

router.get('/', asyncHandler(async (req, res) => {
  const perms = permissionsEffectives(req.utilisateur);
  const ok = perms.facturation || perms.rapports || req.utilisateur.role === 'admin';
  if (!ok) return res.status(403).json({ erreur: 'Accès refusé' });
  const { rows } = await pool.query(
    `SELECT f.*, c.numero AS commande_numero FROM factures f
     LEFT JOIN commandes c ON c.id = f.commande_id ORDER BY f.creee_le DESC LIMIT 500`
  );
  res.json(rows);
}));

router.get('/:id', asyncHandler(async (req, res) => {
  const { rows } = await pool.query(
    `SELECT f.*, c.numero AS commande_numero, c.type, c.mode_paiement
     FROM factures f LEFT JOIN commandes c ON c.id = f.commande_id WHERE f.id=$1`,
    [req.params.id]
  );
  if (!rows[0]) return res.status(404).json({ erreur: 'Facture introuvable' });
  const { rows: items } = await pool.query(
    'SELECT ci.* FROM commande_items ci WHERE ci.commande_id=$1', [rows[0].commande_id]
  );
  res.json({ ...rows[0], items });
}));

module.exports = router;
