// server.js — point d'entrée de paiement-service.
// Microservice autonome, port 3003 : il gère les cotisations que les joueurs payent au club.

const express = require('express');
const db = require('./data/paiements');
const partagerDonnees = require('./partagerDonnees');
const app = express();
const PORT = 3003;

// CORS : le navigateur bloque une page qui appelle un autre port, sauf si le service l'autorise.
// Ici, on autorise seulement la page d'accueil, qui vient de auth-service (port 3001).
app.use((req, res, next) => {
  res.set('Access-Control-Allow-Origin', 'http://localhost:3001');
  res.set('Access-Control-Allow-Headers', 'Authorization, Content-Type');
  res.set('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE');
  // Avant la vraie requête, le navigateur demande la permission avec OPTIONS. On répond oui, sans contenu.
  if (req.method === 'OPTIONS') return res.sendStatus(204);
  next();
});

// express.json() lit le JSON envoyé par le client (POST / PUT).
// Sans cette ligne, req.body reste vide.
app.use(express.json());

// En ligne, les copies du service partagent leurs données. Placé avant les routes.
app.use(partagerDonnees('paiements', db));

const paiementsRoutes = require('./routes/paiements');
// La route '/mes-paiements' du fichier devient '/paiements/mes-paiements'.
app.use('/paiements', paiementsRoutes);

// Route de test : prouve que le serveur répond.
app.get('/', (req, res) => {
  res.send('paiement-service OK');
});

// 404 : aucune route n'a répondu (URL inconnue). Placé après toutes les routes.
app.use((req, res) => {
  res.status(404).json({ erreur: 'Route introuvable' });
});

// Middleware d'erreur : 4 arguments (err, req, res, next).
// Il s'exécute par exemple quand express.json() reçoit du JSON invalide (400).
app.use((err, req, res, next) => {
  console.error(err.message);
  const statut = err.status || 500;
  res.status(statut).json({ erreur: statut === 400 ? 'JSON invalide' : 'Erreur serveur' });
});

app.listen(PORT, () => {
  console.log(`paiement-service démarré : http://localhost:${PORT}`);
});
