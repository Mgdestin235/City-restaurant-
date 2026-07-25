const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const pool = require('../db/pool');
const { authentifier, permissionsEffectives } = require('../middleware/auth');
const asyncHandler = require('../middleware/asyncHandler');

const router = express.Router();

async function journaliser(utilisateurId, action) {
  await pool.query('INSERT INTO journal (utilisateur_id, action) VALUES ($1,$2)', [utilisateurId, action]);
}

router.post('/login', asyncHandler(async (req, res) => {
  const { identifiant, code } = req.body;
  if (!identifiant || !code) return res.status(400).json({ erreur: 'Identifiant et code requis' });

  const { rows } = await pool.query('SELECT * FROM utilisateurs WHERE identifiant = $1', [identifiant]);
  const u = rows[0];
  if (!u || !u.actif) {
    await journaliser(null, `Échec de connexion (identifiant « ${identifiant} » inconnu ou désactivé)`);
    return res.status(401).json({ erreur: 'Identifiant ou code incorrect' });
  }
  const ok = await bcrypt.compare(code, u.mot_de_passe);
  if (!ok) {
    await journaliser(u.id, 'Échec de connexion (code erroné)');
    return res.status(401).json({ erreur: 'Identifiant ou code incorrect' });
  }

  const token = jwt.sign(
    { id: u.id, nom: u.nom, identifiant: u.identifiant, role: u.role, permissions: u.permissions },
    process.env.JWT_SECRET,
    { expiresIn: '12h' }
  );
  await journaliser(u.id, 'Connexion réussie');
  res.json({
    token,
    utilisateur: { id: u.id, nom: u.nom, identifiant: u.identifiant, role: u.role, permissions: permissionsEffectives(u) },
  });
}));

router.get('/moi', authentifier, (req, res) => res.json({ utilisateur: req.utilisateur, permissions: permissionsEffectives(req.utilisateur) }));

module.exports = router;
