const express = require('express');
const bcrypt = require('bcryptjs');
const pool = require('../db/pool');
const { authentifier, exigerPermission, MODULES } = require('../middleware/auth');
const asyncHandler = require('../middleware/asyncHandler');

const router = express.Router();
router.use(authentifier, exigerPermission('utilisateurs'));

async function journaliser(utilisateurId, action) {
  await pool.query('INSERT INTO journal (utilisateur_id, action) VALUES ($1,$2)', [utilisateurId, action]);
}

router.get('/', asyncHandler(async (req, res) => {
  const { rows } = await pool.query('SELECT id, nom, identifiant, role, permissions, actif, cree_le FROM utilisateurs ORDER BY nom');
  res.json(rows);
}));

router.get('/modules', (req, res) => res.json(MODULES));

router.post('/', asyncHandler(async (req, res) => {
  const { nom, identifiant, code, role } = req.body;
  if (!nom || !identifiant || !code || !['admin', 'caissier', 'serveur', 'cuisinier'].includes(role)) {
    return res.status(400).json({ erreur: 'Nom, identifiant, code et rôle valide requis' });
  }
  if (!/^\d{4,8}$/.test(code)) return res.status(400).json({ erreur: 'Le code doit contenir 4 à 8 chiffres' });
  const hash = await bcrypt.hash(code, 12);
  try {
    const { rows } = await pool.query(
      `INSERT INTO utilisateurs (nom, identifiant, mot_de_passe, role) VALUES ($1,$2,$3,$4)
       RETURNING id, nom, identifiant, role, permissions, actif`,
      [nom, identifiant, hash, role]
    );
    await journaliser(req.utilisateur.id, `Utilisateur créé : ${nom} (${role})`);
    res.status(201).json(rows[0]);
  } catch (e) {
    if (e.code === '23505') return res.status(409).json({ erreur: 'Cet identifiant existe déjà' });
    throw e;
  }
}));

router.patch('/:id', asyncHandler(async (req, res) => {
  const { nom, role, actif, permissions } = req.body;
  const { rows } = await pool.query(
    `UPDATE utilisateurs SET nom=COALESCE($1,nom), role=COALESCE($2,role), actif=COALESCE($3,actif),
     permissions=COALESCE($4,permissions) WHERE id=$5
     RETURNING id, nom, identifiant, role, permissions, actif`,
    [nom, role, actif, permissions ? JSON.stringify(permissions) : null, req.params.id]
  );
  if (!rows[0]) return res.status(404).json({ erreur: 'Utilisateur introuvable' });
  await journaliser(req.utilisateur.id, `Utilisateur modifié : ${rows[0].nom}`);
  res.json(rows[0]);
}));

router.post('/:id/code', asyncHandler(async (req, res) => {
  const { code } = req.body;
  if (!/^\d{4,8}$/.test(code || '')) return res.status(400).json({ erreur: 'Le code doit contenir 4 à 8 chiffres' });
  const hash = await bcrypt.hash(code, 12);
  await pool.query('UPDATE utilisateurs SET mot_de_passe=$1 WHERE id=$2', [hash, req.params.id]);
  await journaliser(req.utilisateur.id, `Code réinitialisé pour l'utilisateur #${req.params.id}`);
  res.status(204).end();
}));

router.delete('/:id', asyncHandler(async (req, res) => {
  if (Number(req.params.id) === req.utilisateur.id) return res.status(400).json({ erreur: 'Impossible de se supprimer soi-même' });
  await pool.query('DELETE FROM utilisateurs WHERE id=$1', [req.params.id]);
  await journaliser(req.utilisateur.id, `Utilisateur #${req.params.id} supprimé`);
  res.status(204).end();
}));

module.exports = router;
