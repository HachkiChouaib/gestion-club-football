// routes/paiements.js — les cotisations des joueurs.
// Le joueur voit SEULEMENT ses paiements. L'admin voit tout, crée et marque payé.

const express = require('express');
const router = express.Router();
const db = require('../data/paiements');
const { verifierToken, verifierRole } = require('../verifierToken');

// Toutes les routes de ce fichier exigent un token valide.
router.use(verifierToken);

// GET /paiements/mes-paiements — les paiements de l'utilisateur connecté.
// L'id vient du token, jamais de l'URL : un joueur ne peut pas demander ceux d'un autre.
router.get('/mes-paiements', (req, res) => {
  res.json(db.paiements.filter(p => p.joueurId === req.utilisateur.id));
});

// GET /paiements — tous les paiements (admin). Filtre possible : /paiements?joueurId=2
router.get('/', verifierRole('admin'), (req, res) => {
  const { joueurId } = req.query;
  res.json(joueurId ? db.paiements.filter(p => p.joueurId === Number(joueurId)) : db.paiements);
});

// POST /paiements — créer une cotisation (admin).
// Le client envoie { joueurId, mois, montant }, par exemple { "joueurId": 2, "mois": "2027-02", "montant": 1000 }.
router.post('/', verifierRole('admin'), (req, res) => {
  const { joueurId, mois, montant } = req.body;
  if (!Number.isInteger(joueurId) || joueurId < 1) return res.status(400).json({ erreur: 'joueurId est obligatoire' });
  // La forme attendue : 4 chiffres, un tiret, puis un mois de 01 à 12.
  // typeof : sans lui, ["2027-01"] (un tableau) passerait et contournerait le contrôle des doublons.
  if (typeof mois !== 'string' || !/^\d{4}-(0[1-9]|1[0-2])$/.test(mois)) return res.status(400).json({ erreur: 'mois doit être comme 2027-01' });
  if (typeof montant !== 'number' || !(montant > 0)) return res.status(400).json({ erreur: 'montant doit être un nombre positif' });
  if (db.paiements.some(p => p.joueurId === joueurId && p.mois === mois)) {
    return res.status(409).json({ erreur: 'Ce joueur a déjà une cotisation pour ce mois' });
  }
  const paiement = { id: db.prochainId++, joueurId, mois, montant, statut: 'à payer', datePaiement: null };
  db.paiements.push(paiement);
  res.status(201).json(paiement);
});

// PUT /paiements/:id/payer — marquer payé (admin), quand le joueur a donné l'argent au club.
router.put('/:id/payer', verifierRole('admin'), (req, res) => {
  const paiement = db.paiements.find(p => p.id === Number(req.params.id));
  if (!paiement) return res.status(404).json({ erreur: 'Paiement introuvable' });
  // Déjà payé : on garde la première date de paiement.
  if (paiement.statut === 'payé') return res.status(409).json({ erreur: 'Déjà payé le ' + paiement.datePaiement });
  paiement.statut = 'payé';
  // toISOString() donne "2027-01-05T08:30:00.000Z" : on garde les 10 premiers caractères.
  paiement.datePaiement = new Date().toISOString().slice(0, 10);
  res.json(paiement);
});

module.exports = router;
