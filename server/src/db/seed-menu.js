// Peuple la base avec la vraie carte CITY RESTAURANT (17 catégories, 109 plats).
// N'écrase rien : ne s'exécute que si la table categories est vide.
// Usage : node src/db/seed-menu.js
require('dotenv').config();
const pool = require('./pool');

const ICONS = {
  cocktail: `<path d="M20 22h56L50 50v24"/><path d="M50 74h16M50 74H34"/><path d="M20 22l30 20 30-20"/>`,
  cafe: `<path d="M24 38h36v18a18 18 0 01-36 0z"/><path d="M60 42h8a9 9 0 010 18h-8"/><path d="M32 28q0-6 4-8M42 28q0-6 4-8M52 28q0-6 4-8"/>`,
  soda: `<rect x="32" y="18" width="30" height="58" rx="7"/><path d="M38 18v-4M56 18v-4M32 32h30"/>`,
  jus: `<path d="M30 24h34l-5 48H35z"/><path d="M56 20l9-9M38 24v48"/>`,
  viande: `<path d="M24 18v26q0 10-9 10v26M15 18v14M24 18v14M33 18v14"/><path d="M64 18c-9 0-9 12-9 18s0 14 9 14v28"/>`,
  volaille: `<path d="M48 20c14 0 20 12 16 24-3 9-2 16 4 22-10 4-20-2-22-10-6 10-18 12-24 4-8-10 0-20 8-24-6-8-2-16 6-20a18 18 0 0112 4z"/>`,
  crustace: `<path d="M20 60q10-30 32-32M28 56q8-20 24-24M52 24q16 0 20 18-10 6-16 24-8-2-10-10-8 2-14-4 4-14 20-28z"/>`,
  spaghetti: `<path d="M20 30q14-10 28 0t28 0M20 44q14-10 28 0t28 0M20 58q14-10 28 0t28 0"/><circle cx="48" cy="72" r="4" fill="#D9A536" stroke="none"/>`,
  pizza: `<path d="M48 18L78 74H18z"/><circle cx="48" cy="40" r="3" fill="#D9A536" stroke="none"/><circle cx="40" cy="54" r="3" fill="#D9A536" stroke="none"/><circle cx="58" cy="54" r="3" fill="#D9A536" stroke="none"/>`,
  taco: `<path d="M14 54a34 20 0 0168 0z"/><path d="M22 54q4-10 26-10t26 10"/>`,
  sandwich: `<path d="M18 44h60l-8 20H26z"/><path d="M22 44q26-20 52 0"/><path d="M26 64h44"/>`,
  poisson: `<path d="M16 48q20-22 44-14-4 14 0 28-24 8-44-14z"/><path d="M60 40l14-10-2 18 2 18-14-10"/><circle cx="30" cy="44" r="2.5" fill="#D9A536" stroke="none"/>`,
  soupe: `<path d="M20 46h56a28 20 0 01-56 0z"/><path d="M28 46q0-8 6-8M40 46q0-10 6-10M52 46q0-8 6-8"/><path d="M14 46h68"/>`,
  salade: `<path d="M20 50a28 18 0 0156 0z"/><path d="M48 50V26M36 50l-6-20M60 50l6-20"/>`,
  crepe: `<ellipse cx="48" cy="30" rx="26" ry="8"/><ellipse cx="48" cy="44" rx="26" ry="8"/><ellipse cx="48" cy="58" rx="26" ry="8"/>`,
  omelette: `<ellipse cx="48" cy="52" rx="30" ry="18"/><circle cx="48" cy="50" r="10" fill="#D9A536" stroke="none"/>`,
  supplement: `<circle cx="48" cy="48" r="28"/><path d="M48 34v28M34 48h28"/>`,
};
const svgIcon = (key) => "data:image/svg+xml," + encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96"><rect width="96" height="96" rx="18" fill="#161A22"/><g fill="none" stroke="#D9A536" stroke-width="4" stroke-linecap="round" stroke-linejoin="round">${ICONS[key]}</g></svg>`
);

const CATS = [
  ["Cocktails sans alcool", "cocktail"], ["Boissons chaudes", "cafe"], ["Boissons non alcoolisées", "soda"],
  ["Jus de fruits naturels", "jus"], ["Viandes", "viande"], ["Volailles", "volaille"], ["Crustacés", "crustace"],
  ["Spaghettis", "spaghetti"], ["Pizzas", "pizza"], ["Tacos", "taco"], ["Sandwichs & Burgers", "sandwich"],
  ["Poissons", "poisson"], ["Soupes", "soupe"], ["Salades", "salade"], ["Crêpes", "crepe"],
  ["Omelettes", "omelette"], ["Suppléments", "supplement"],
];

const PRODUITS = {
  "Cocktails sans alcool": [["All Vitamines", 2500], ["La Douceur Daline", 2500], ["Moursal Sprit", 2500], ["Le Chari", 2500], ["Virgin Mojito", 2500], ["Main du Kanem", 2500], ["Sunshine", 2500], ["Assiette de fruits", 3000]],
  "Boissons chaudes": [["Café Expresso", 1500], ["Café Chaud", 1500], ["Café Froid", 1500], ["Cappuccino Light", 2500], ["Thé Vert", 2500], ["Café au lait", 2500], ["Gingembre chaud", 2500]],
  "Boissons non alcoolisées": [["Coca Cola", 1500], ["Fanta", 1500], ["Sprite", 1500], ["Eau Minérale", 500], ["Red Bull", 3000]],
  "Jus de fruits naturels": [["Jus Mangue", 2000], ["Jus Banane", 2000], ["Jus Avocat", 2000], ["Jus Pastèque", 2000], ["Jus Ananas", 2000], ["Jus Gingembre", 2500], ["Jus Orange", 2500], ["Jus Citron", 2500]],
  "Viandes": [["Steak de Filet de Bœuf", 5000], ["Brochette de Bœuf Marinée", 5000], ["Wok de Bœuf", 5000], ["Steak de Filet de Chameau épicé", 5000], ["Agneau Fondant au Four", 4000], ["Émincé de Bœuf", 6000], ["Plat Mixte (Bœuf, Capitaine, Poulet)", 8000]],
  "Volailles": [["Poulet local au Four", 5000], ["Fricassée de Poulet", 5000], ["Poulet DG", 5000], ["Wok de Poulet", 5000], ["Brochette de Poulet aux Épices locales", 5000], ["Steak de Filet de Poulet aux Herbes", 5000], ["Poulet Panné", 6000], ["Émincé de Blanc de Poulet", 6000]],
  "Crustacés": [["Gambas Royale Sauce Crème", 12000], ["Gambas Sautées aux Légumes", 12000], ["Crevettes Sautées aux Légumes", 12000], ["Crevettes Pannées", 13000]],
  "Spaghettis": [["Spaghetti au Légume", 4000], ["Spaghetti à la Crème au Fromage", 5000], ["Spaghetti aux Carreaux de Capitaine", 7000], ["Spaghetti Bolognaise", 4000], ["Spaghetti Sauté à la Viande", 5000], ["Spaghetti Sauté au Poulet", 5000], ["Spaghetti Sauté au Thon", 6000], ["Spaghetti Sauté Jambon", 7000]],
  "Pizzas": [["Pizza à la Viande", 5000], ["Pizza au Fromage", 7000], ["Pizza au Poulet", 6000], ["Pizza au Jambon", 7000], ["Pizza au Thon", 6000], ["Pizza au Légume", 5000], ["Pizza Margarita", 4000], ["Pizza au Champignon", 7000], ["Pizza Mixte", 8000]],
  "Tacos": [["Tacos Poulet", 5000], ["Tacos Viande Hachée", 4000], ["Tacos Filet Bœuf", 5000], ["Tacos Thon", 5000], ["Tacos Omelette", 4000], ["Tacos Avocat", 4000], ["Tacos Filet de Capitaine", 6000]],
  "Sandwichs & Burgers": [["Sandwich Omelette", 2500], ["Sandwich Omelette (Thon, Poulet, Viande)", 3000], ["Sandwich Omelette (Jambon)", 4000], ["Sandwich Viande", 2000], ["Sandwich Poulet", 2500], ["Sandwich Thon", 2500], ["Sandwich Jambon", 3000], ["Hamburger Viande", 5000]],
  "Poissons": [["Filet de Capitaine Frit", 6000], ["Filet de Capitaine Panné", 7000], ["Brochette de Capitaine", 6000], ["Carpe Braisée", 6000], ["Carreaux de Capitaine Sautés", 7000]],
  "Soupes": [["Soupe Viande", 5000], ["Soupe Poisson", 6000], ["Soupe Poulet", 5000], ["Soupe Légume", 4000], ["Soupe Légume Écrasé", 4000]],
  "Salades": [["Salade de Légume", 3500], ["Salade du Chef", 5000], ["Assiette d'Avocat", 4000]],
  "Crêpes": [["Crêpe Nature", 2000], ["Crêpe Chocolat", 2000], ["Crêpe Banane", 2500], ["Crêpe Ananas", 2500], ["Crêpe Pomme", 2500], ["Crêpe Tous Fruits", 3000]],
  "Omelettes": [["Omelette Nature", 3000], ["Omelette Légume", 3500], ["Omelette Thon", 4000], ["Omelette Jambon", 5000], ["Omelette Viande Hachée", 4000], ["Omelette Panné", 4000], ["Œuf au Plat", 4000]],
  "Suppléments": [["Supplément Curry / Crème / Tomate", 1000], ["Supplément Fromage", 1000], ["Supplément Pain", 500], ["Supplément Chocolat", 1000]],
};

const STOCK = [
  ["Poulet", "pièce", 20, 5], ["Viande de bœuf", "kg", 15, 4], ["Capitaine", "pièce", 10, 3],
  ["Crevettes", "kg", 8, 2], ["Riz", "kg", 50, 10], ["Huile", "litre", 20, 5],
  ["Farine (pizza/crêpes)", "kg", 15, 4], ["Charbon", "sac", 8, 2],
  ["Eau minérale", "bouteille", 48, 12], ["Fruits frais (jus/cocktails)", "kg", 20, 5],
];

async function main() {
  const { rows } = await pool.query('SELECT COUNT(*)::int AS n FROM categories');
  if (rows[0].n > 0) {
    console.log(`La table categories contient déjà ${rows[0].n} ligne(s) — rien à faire (script non destructif).`);
    await pool.end();
    return;
  }

  const idParNom = {};
  for (let i = 0; i < CATS.length; i++) {
    const [nom, iconKey] = CATS[i];
    const { rows: r } = await pool.query(
      'INSERT INTO categories (nom, image, ordre) VALUES ($1,$2,$3) RETURNING id',
      [nom, svgIcon(iconKey), i]
    );
    idParNom[nom] = r[0].id;
  }
  let nbProduits = 0;
  for (const [catNom, items] of Object.entries(PRODUITS)) {
    for (const [nom, prix] of items) {
      await pool.query('INSERT INTO produits (categorie_id, nom, prix, disponible) VALUES ($1,$2,$3,true)', [idParNom[catNom], nom, prix]);
      nbProduits++;
    }
  }
  for (const [nom, unite, qte, seuil] of STOCK) {
    await pool.query('INSERT INTO articles_stock (nom, unite, qte, seuil) VALUES ($1,$2,$3,$4)', [nom, unite, qte, seuil]);
  }
  console.log(`Carte injectée : ${CATS.length} catégories, ${nbProduits} plats, ${STOCK.length} articles de stock.`);
  await pool.end();
}
main().catch((e) => { console.error(e); process.exit(1); });
