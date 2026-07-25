// Express 4 ne rattrape pas les rejets de promesses dans les routes async :
// sans ce filet, une erreur de base de données ferait planter tout le serveur
// au lieu de répondre une simple erreur 500 au client concerné.
module.exports = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
