// data/paiements.js — les cotisations, en mémoire.
// C'est le joueur qui paye le club : une ligne = une cotisation due pour un mois.
// joueurId est l'id du COMPTE dans auth-service, celui qui est écrit dans le token.

const db = {
  paiements: [
    { id: 1, joueurId: 2, mois: '2026-12', montant: 1000, statut: 'payé', datePaiement: '2026-12-05' },
    { id: 2, joueurId: 2, mois: '2027-01', montant: 1000, statut: 'à payer', datePaiement: null },
    { id: 3, joueurId: 3, mois: '2027-01', montant: 1000, statut: 'payé', datePaiement: '2027-01-02' },
    { id: 4, joueurId: 4, mois: '2027-01', montant: 800, statut: 'à payer', datePaiement: null },
    { id: 5, joueurId: 5, mois: '2027-01', montant: 800, statut: 'payé', datePaiement: '2027-01-02' }
  ],
  prochainId: 6
};

module.exports = db;
