const jwt = require('jsonwebtoken');

// Modules pilotables individuellement par l'administrateur, en plus du rôle de base.
const MODULES = ['dashboard', 'restaurant', 'categories', 'tables', 'stock', 'rapports', 'parametres', 'utilisateurs', 'securite'];

// Accès par défaut de chaque rôle — l'administrateur peut ensuite affiner via `permissions`.
const DEFAUTS_ROLE = {
  // L'administrateur a accès à tout, y compris les actions métier (prise de commande, paiement,
  // cuisine, facturation) — pas seulement les écrans de gestion — pour pouvoir tout superviser.
  admin:     { dashboard: true, restaurant: true, categories: true, tables: true, stock: true, rapports: true, parametres: true, utilisateurs: true, securite: true,
               commandes: true, paiement: true, facturation: true, cuisine: true },
  caissier:  { dashboard: false, restaurant: false, categories: false, tables: true, stock: false, rapports: false, parametres: false, utilisateurs: false, securite: false, paiement: true, facturation: true },
  serveur:   { dashboard: false, restaurant: false, categories: false, tables: true, stock: false, rapports: false, parametres: false, utilisateurs: false, securite: false, commandes: true },
  cuisinier: { dashboard: false, restaurant: false, categories: false, tables: false, stock: false, rapports: false, parametres: false, utilisateurs: false, securite: false, cuisine: true },
};

function permissionsEffectives(utilisateur) {
  const base = DEFAUTS_ROLE[utilisateur.role] || {};
  return { ...base, ...(utilisateur.permissions || {}) };
}

function authentifier(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return res.status(401).json({ erreur: 'Authentification requise' });
  try {
    req.utilisateur = jwt.verify(token, process.env.JWT_SECRET);
    next();
  } catch {
    return res.status(401).json({ erreur: 'Session invalide ou expirée' });
  }
}

function exigerPermission(module) {
  return (req, res, next) => {
    const perms = permissionsEffectives(req.utilisateur);
    if (!perms[module]) return res.status(403).json({ erreur: `Accès refusé au module « ${module} »` });
    next();
  };
}

module.exports = { authentifier, exigerPermission, permissionsEffectives, MODULES, DEFAUTS_ROLE };
