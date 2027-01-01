// data/paiements.js — les cotisations, en mémoire.
// C'est le joueur qui paye le club : une ligne = une cotisation due pour un mois.
// joueurId est l'id du COMPTE dans auth-service, celui qui est écrit dans le token.

const db = {
  paiements: [
    { id: 1, joueurId: 2, mois: '2026-12', montant: 1000, statut: 'payé', datePaiement: '2026-12-05' },
    { id: 2, joueurId: 2, mois: '2027-01', montant: 1000, statut: 'à payer', datePaiement: null }
  ],
  prochainId: 3
};

module.exports = db;
