// Applique le schéma et crée le premier compte administrateur si la base est vide.
// Usage : node src/db/migrate.js
require('dotenv').config();
const fs = require('fs');
const path = require('path');
const bcrypt = require('bcryptjs');
const pool = require('./pool');

async function main() {
  const sql = fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8');
  await pool.query(sql);
  console.log('Schéma appliqué.');

  const { rows } = await pool.query('SELECT COUNT(*)::int AS n FROM utilisateurs');
  if (rows[0].n === 0) {
    const pin = process.env.ADMIN_PIN_INITIAL || '2350';
    const hash = await bcrypt.hash(pin, 12);
    await pool.query(
      `INSERT INTO utilisateurs (nom, identifiant, mot_de_passe, role, actif)
       VALUES ('Administrateur', 'admin', $1, 'admin', true)`,
      [hash]
    );
    console.log(`Compte administrateur créé — identifiant "admin", code "${pin}". À changer dès la première connexion.`);
  }

  await pool.end();
}

main().catch((e) => { console.error(e); process.exit(1); });
