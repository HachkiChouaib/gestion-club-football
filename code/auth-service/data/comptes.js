// data/comptes.js — les données du service, en mémoire.
// Elles repartent à zéro à chaque redémarrage du serveur.

const bcrypt = require('bcryptjs');

// Un compte : { id, nom, email, motDePasse (CHIFFRÉ, jamais en clair), role }
// role : 'admin' ou 'joueur'.
const db = {
  comptes: [
    // Deux comptes de départ, pour la démonstration.
    { id: 1, nom: 'Admin', email: 'admin@academie.ma', motDePasse: bcrypt.hashSync('admin123', 10), role: 'admin' },
    { id: 2, nom: 'Karim Lahlou', email: 'karim@academie.ma', motDePasse: bcrypt.hashSync('joueur123', 10), role: 'joueur' }
  ],
  prochainId: 3
};

module.exports = db;
