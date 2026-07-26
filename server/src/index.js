require('dotenv').config();
const express = require('express');
const http = require('http');
const cors = require('cors');
const jwt = require('jsonwebtoken');
const { Server } = require('socket.io');

const authRoutes = require('./routes/auth');
const tablesRoutes = require('./routes/tables');
const menuRoutes = require('./routes/menu');
const commandesRoutes = require('./routes/commandes');
const stockRoutes = require('./routes/stock');
const utilisateursRoutes = require('./routes/utilisateurs');
const rapportsRoutes = require('./routes/rapports');
const journalRoutes = require('./routes/journal');
const parametresRoutes = require('./routes/parametres');
const facturesRoutes = require('./routes/factures');

const app = express();
app.use(cors({ origin: process.env.CORS_ORIGIN || '*' }));
app.use(express.json());

const server = http.createServer(app);
const io = new Server(server, { cors: { origin: process.env.CORS_ORIGIN || '*' } });
app.set('io', io);

// Chaque appareil rejoint une "salle" Socket.IO selon son rôle, pour ne recevoir
// que les événements temps réel qui le concernent (cuisine, salle, tableau de bord).
io.use((socket, next) => {
  try {
    const token = socket.handshake.auth?.token;
    socket.utilisateur = jwt.verify(token, process.env.JWT_SECRET);
    next();
  } catch {
    next(new Error('Authentification requise'));
  }
});
io.on('connection', (socket) => {
  const { role } = socket.utilisateur;
  if (role === 'cuisinier') socket.join('cuisine');
  if (role === 'serveur') socket.join('salle');
  if (role === 'admin' || role === 'caissier') socket.join('dashboard');
  socket.join('salle'); // le caissier/admin peuvent aussi vouloir suivre l'état des tables
});

app.get('/', (req, res) => res.json({ nom: 'CITY RESTAURANT — API', statut: 'en ligne' }));
app.get('/sante', (req, res) => res.json({ ok: true }));

app.use('/api/auth', authRoutes);
app.use('/api/tables', tablesRoutes);
app.use('/api/menu', menuRoutes);
app.use('/api/commandes', commandesRoutes);
app.use('/api/stock', stockRoutes);
app.use('/api/utilisateurs', utilisateursRoutes);
app.use('/api/rapports', rapportsRoutes);
app.use('/api/journal', journalRoutes);
app.use('/api/parametres', parametresRoutes);
app.use('/api/factures', facturesRoutes);

app.use((req, res) => res.status(404).json({ erreur: 'Route introuvable' }));
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ erreur: 'Erreur interne du serveur' });
});

const PORT = process.env.PORT || 4000;
server.listen(PORT, () => console.log(`API CITY RESTAURANT en écoute sur le port ${PORT}`));
