// data/comptes.js — les données du service, en mémoire.
// Elles repartent à zéro à chaque redémarrage du serveur.

const bcrypt = require('bcryptjs');

// Un compte : { id, nom, email, motDePasse (HACHÉ, jamais en clair), role }
// role : 'admin' ou 'joueur'.
// Le mot de passe de démonstration des joueurs : joueur123.
const motDePasseJoueur = bcrypt.hashSync('joueur123', 10);

const db = {
  comptes: [
    // Les comptes de départ, pour la démonstration : l'admin et les 4 joueurs du club.
    { id: 1, nom: 'Admin', email: 'admin@academie.ma', motDePasse: bcrypt.hashSync('admin123', 10), role: 'admin' },
    { id: 2, nom: 'Karim Lahlou', email: 'karim@academie.ma', motDePasse: motDePasseJoueur, role: 'joueur' },
    { id: 3, nom: 'Anas Kabbaj', email: 'anas@academie.ma', motDePasse: motDePasseJoueur, role: 'joueur' },
    { id: 4, nom: 'Nabil Fassi', email: 'nabil@academie.ma', motDePasse: motDePasseJoueur, role: 'joueur' },
    { id: 5, nom: 'Zakaria Naciri', email: 'zakaria@academie.ma', motDePasse: motDePasseJoueur, role: 'joueur' }
  ],
  prochainId: 6
};

module.exports = db;
