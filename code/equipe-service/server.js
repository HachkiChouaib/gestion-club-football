// server.js — point d'entrée de equipe-service.
// Microservice autonome, port 3002 : il gère les équipes et les joueurs.

const express = require('express');
const app = express();
const PORT = 3002;

// express.json() lit le JSON envoyé par le client (POST / PUT).
// Sans cette ligne, req.body reste vide.
app.use(express.json());

const equipesRoutes = require('./routes/equipes');
const joueursRoutes = require('./routes/joueurs');
// La route '/:id' du fichier joueurs.js devient '/joueurs/:id'.
app.use('/equipes', equipesRoutes);
app.use('/joueurs', joueursRoutes);

// Route de test : prouve que le serveur répond.
app.get('/', (req, res) => {
  res.send('equipe-service OK');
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
  console.log(`equipe-service démarré : http://localhost:${PORT}`);
});
