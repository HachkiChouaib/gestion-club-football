// data/club.js — les équipes et les joueurs, en mémoire.
// Ils repartent à zéro à chaque redémarrage du serveur.

// ANNEE_MIN : l'année de naissance minimale par catégorie, saison 2026-2027.
// Un joueur plus jeune peut jouer plus haut, un joueur trop âgé est refusé.
// U15, U17 et U20 sont des Juniors. Senior accepte tous les âges.
const ANNEE_MIN = { U15: 2012, U17: 2010, U20: 2007, Senior: 1900 };
const POSTES = ['Gardien', 'Défenseur', 'Milieu', 'Attaquant'];

const db = {
  equipes: [
    { id: 1, nom: 'Académie Seniors', categorie: 'Senior' },
    { id: 2, nom: 'Académie U20', categorie: 'U20' },
    { id: 3, nom: 'Académie U17', categorie: 'U17' }
  ],
  // compteId : l'id du COMPTE dans auth-service. Un joueur du club est toujours une personne inscrite.
  joueurs: [
    { id: 1, compteId: 2, nom: 'Karim Lahlou', numero: 1, poste: 'Gardien', anneeNaissance: 1999, equipeId: 1 },
    { id: 2, compteId: 3, nom: 'Anas Kabbaj', numero: 10, poste: 'Milieu', anneeNaissance: 2000, equipeId: 1 },
    { id: 3, compteId: 4, nom: 'Nabil Fassi', numero: 9, poste: 'Attaquant', anneeNaissance: 2008, equipeId: 2 },
    { id: 4, compteId: 5, nom: 'Zakaria Naciri', numero: 5, poste: 'Défenseur', anneeNaissance: 2011, equipeId: 3 }
  ],
  prochainIdEquipe: 4,
  prochainIdJoueur: 5
};

module.exports = { db, ANNEE_MIN, POSTES };
