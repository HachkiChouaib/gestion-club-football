// server.js — point d'entrée de auth-service.
// Microservice autonome, port 3001 : il gère seulement les comptes et la connexion.

const express = require('express');
const db = require('./data/comptes');
const partagerDonnees = require('./partagerDonnees');
const app = express();
const PORT = 3001;

// express.static envoie les fichiers du dossier public : c'est le site du club.
// GET / renvoie public/index.html.
app.use(express.static(__dirname + '/public'));

// express.json() lit le JSON envoyé par le client (POST / PUT).
// Sans cette ligne, req.body reste vide.
app.use(express.json());

// En ligne, les copies du service partagent leurs comptes. Placé avant les routes.
app.use(partagerDonnees('comptes', db));

const authRoutes = require('./routes/auth');
// Les routes sont montées à la racine : POST /register, POST /login et GET /comptes.
app.use('/', authRoutes);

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
  console.log(`auth-service démarré : http://localhost:${PORT}`);
});
