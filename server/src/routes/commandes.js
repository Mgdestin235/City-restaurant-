const express = require('express');
const pool = require('../db/pool');
const { authentifier, exigerPermission, permissionsEffectives } = require('../middleware/auth');
const asyncHandler = require('../middleware/asyncHandler');

const router = express.Router();
router.use(authentifier);

async function journaliser(utilisateurId, action) {
  await pool.query('INSERT INTO journal (utilisateur_id, action) VALUES ($1,$2)', [utilisateurId, action]);
}
async function prochainNumero() {
  const jour = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const { rows } = await pool.query(
    `SELECT COUNT(*)::int AS n FROM commandes WHERE numero LIKE $1`, [`${jour}-%`]
  );
  return `${jour}-${String(rows[0].n + 1).padStart(3, '0')}`;
}
async function chargerCommande(id) {
  const { rows: cmd } = await pool.query('SELECT * FROM commandes WHERE id=$1', [id]);
  if (!cmd[0]) return null;
  const { rows: items } = await pool.query('SELECT * FROM commande_items WHERE commande_id=$1', [id]);
  return { ...cmd[0], items };
}

// Le tableau de bord/rapports (admin) voit tout ; le cuisinier ne voit que les commandes actives ;
// le serveur ne voit que les siennes ; le caissier voit tout ce qui n'est pas encore payé (+ historique récent).
router.get('/', asyncHandler(async (req, res) => {
  const perms = permissionsEffectives(req.utilisateur);
  let sql = 'SELECT c.*, t.nom AS table_nom FROM commandes c LEFT JOIN tables_salle t ON t.id=c.table_id';
  const cond = [], params = [];
  if (perms.cuisine && !perms.dashboard) { cond.push(`c.statut IN ('attente','prepa','prete')`); }
  if (perms.commandes && !perms.dashboard) { params.push(req.utilisateur.id); cond.push(`c.serveur_id = $${params.length}`); }
  if (cond.length) sql += ' WHERE ' + cond.join(' AND ');
  sql += ' ORDER BY c.creee_le DESC LIMIT 200';
  const { rows } = await pool.query(sql, params);
  res.json(rows);
}));

router.get('/:id', asyncHandler(async (req, res) => {
  const cmd = await chargerCommande(req.params.id);
  if (!cmd) return res.status(404).json({ erreur: 'Commande introuvable' });
  res.json(cmd);
}));

// Création + transmission automatique en cuisine (temps réel via Socket.IO).
router.post('/', exigerPermission('commandes'), asyncHandler(async (req, res) => {
  const { type, table_id, items } = req.body;
  if (!['surplace', 'emporter', 'livraison'].includes(type)) return res.status(400).json({ erreur: 'Type de commande invalide' });
  if (!Array.isArray(items) || !items.length) return res.status(400).json({ erreur: 'La commande est vide' });

  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const numero = await prochainNumero();
    const total = items.reduce((s, i) => s + i.prix * i.qte, 0);
    const { rows: cmdRows } = await client.query(
      `INSERT INTO commandes (numero, type, table_id, serveur_id, total) VALUES ($1,$2,$3,$4,$5) RETURNING *`,
      [numero, type, table_id || null, req.utilisateur.id, total]
    );
    const commande = cmdRows[0];
    for (const it of items) {
      await client.query(
        'INSERT INTO commande_items (commande_id, produit_id, nom, prix, qte) VALUES ($1,$2,$3,$4,$5)',
        [commande.id, it.produit_id || null, it.nom, it.prix, it.qte]
      );
    }
    if (type === 'surplace' && table_id) {
      await client.query(`UPDATE tables_salle SET etat='occupee' WHERE id=$1`, [table_id]);
    }
    await client.query('COMMIT');

    const complete = await chargerCommande(commande.id);
    await journaliser(req.utilisateur.id, `Commande ${numero} créée et transmise en cuisine`);
    const io = req.app.get('io');
    io.to('cuisine').emit('commande:nouvelle', complete);   // le cuisinier la voit apparaître immédiatement
    io.to('dashboard').emit('commande:nouvelle', complete);
    res.status(201).json(complete);
  } catch (e) {
    await client.query('ROLLBACK');
    res.status(500).json({ erreur: 'Échec de création de la commande', detail: e.message });
  } finally {
    client.release();
  }
}));

// Le cuisinier fait avancer la préparation ; la serveuse est notifiée en temps réel quand c'est prêt.
router.patch('/:id/statut', exigerPermission('cuisine'), asyncHandler(async (req, res) => {
  const { statut } = req.body;
  if (!['prepa', 'prete', 'servie'].includes(statut)) return res.status(400).json({ erreur: 'Statut invalide' });
  const { rows } = await pool.query(
    `UPDATE commandes SET statut=$1, maj_le=now() WHERE id=$2 RETURNING *`, [statut, req.params.id]
  );
  if (!rows[0]) return res.status(404).json({ erreur: 'Commande introuvable' });
  const complete = await chargerCommande(rows[0].id);
  await journaliser(req.utilisateur.id, `Commande ${rows[0].numero} → ${statut}`);
  const io = req.app.get('io');
  io.to('salle').emit('commande:maj', complete);   // notifie la serveuse que le plat est prêt
  io.to('cuisine').emit('commande:maj', complete);
  io.to('dashboard').emit('commande:maj', complete);
  res.json(complete);
}));

router.patch('/:id/annuler', exigerPermission('commandes'), asyncHandler(async (req, res) => {
  const { rows } = await pool.query(`UPDATE commandes SET statut='annulee', maj_le=now() WHERE id=$1 RETURNING *`, [req.params.id]);
  if (!rows[0]) return res.status(404).json({ erreur: 'Commande introuvable' });
  await journaliser(req.utilisateur.id, `Commande ${rows[0].numero} annulée`);
  const io = req.app.get('io');
  io.to('cuisine').emit('commande:maj', rows[0]);
  io.to('salle').emit('commande:maj', rows[0]);
  io.to('dashboard').emit('commande:maj', rows[0]);
  res.json(rows[0]);
}));

// Paiement → facture → décrément automatique du stock → mise à jour des statistiques (workflow demandé).
router.post('/:id/paiement', exigerPermission('paiement'), asyncHandler(async (req, res) => {
  const { mode_paiement, client_nom, client_nif, client_tel } = req.body;
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const { rows: cmdRows } = await client.query('SELECT * FROM commandes WHERE id=$1 FOR UPDATE', [req.params.id]);
    const commande = cmdRows[0];
    if (!commande) throw Object.assign(new Error('Commande introuvable'), { statusCode: 404 });
    if (commande.paye) throw Object.assign(new Error('Commande déjà payée'), { statusCode: 409 });

    await client.query(`UPDATE commandes SET paye=true, mode_paiement=$1, maj_le=now() WHERE id=$2`, [mode_paiement || null, commande.id]);

    const { rows: items } = await client.query('SELECT * FROM commande_items WHERE commande_id=$1', [commande.id]);

    // Décrémentation automatique du stock selon les recettes liées à chaque plat vendu.
    for (const it of items) {
      if (!it.produit_id) continue;
      const { rows: ingr } = await client.query('SELECT * FROM recette_ingredients WHERE produit_id=$1', [it.produit_id]);
      for (const ing of ingr) {
        await client.query('UPDATE articles_stock SET qte = GREATEST(0, qte - $1) WHERE id=$2', [ing.quantite * it.qte, ing.article_id]);
      }
    }

    let facture = null;
    if (client_nom) {
      const numero = `FACT-${new Date().getFullYear()}-${String(commande.id).padStart(4, '0')}`;
      const { rows: fRows } = await client.query(
        `INSERT INTO factures (numero, commande_id, client_nom, client_nif, client_tel, total)
         VALUES ($1,$2,$3,$4,$5,$6) RETURNING *`,
        [numero, commande.id, client_nom, client_nif || null, client_tel || null, commande.total]
      );
      facture = fRows[0];
    }

    await client.query('COMMIT');
    const complete = await chargerCommande(commande.id);
    await journaliser(req.utilisateur.id, `Commande ${commande.numero} encaissée (${mode_paiement || 'mode non précisé'})`);
    const io = req.app.get('io');
    io.to('dashboard').emit('commande:maj', complete);
    io.emit('stock:maj'); // les écrans stock ouverts se rafraîchissent
    res.json({ commande: complete, facture });
  } catch (e) {
    await client.query('ROLLBACK');
    res.status(e.statusCode || 500).json({ erreur: e.message });
  } finally {
    client.release();
  }
}));

module.exports = router;
