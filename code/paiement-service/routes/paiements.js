// routes/paiements.js — les cotisations des joueurs.
// Le joueur voit SEULEMENT ses paiements, et déclare qu'il a payé. L'admin voit tout, crée, corrige, supprime et confirme.
// Le statut avance ainsi : 'à payer' -> 'déclaré' (par le joueur) -> 'payé' (par l'admin).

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

// verifierCotisation : contrôle les données envoyées. 400 si elles sont fausses, 409 si le mois existe déjà.
// Utilisé pour créer et pour modifier : en modification, on ne compare pas la cotisation à elle-même.
function verifierCotisation(req, res, next) {
  const { joueurId, mois, montant } = req.body;
  if (!Number.isInteger(joueurId) || joueurId < 1) return res.status(400).json({ erreur: 'joueurId est obligatoire' });
  // La forme attendue : 4 chiffres, un tiret, puis un mois de 01 à 12.
  // typeof : sans lui, ["2027-01"] (un tableau) passerait et contournerait le contrôle des doublons.
  if (typeof mois !== 'string' || !/^\d{4}-(0[1-9]|1[0-2])$/.test(mois)) return res.status(400).json({ erreur: 'mois doit être comme 2027-01' });
  if (typeof montant !== 'number' || !(montant > 0)) return res.status(400).json({ erreur: 'montant doit être un nombre positif' });
  if (db.paiements.some(p => p.id !== Number(req.params.id) && p.joueurId === joueurId && p.mois === mois)) {
    return res.status(409).json({ erreur: 'Ce joueur a déjà une cotisation pour ce mois' });
  }
  next();
}

// trouverNonPaye : la cotisation demandée dans l'adresse. Une cotisation payée ne change plus : c'est la preuve du paiement.
function trouverNonPaye(req, res, next) {
  req.paiement = db.paiements.find(p => p.id === Number(req.params.id));
  if (!req.paiement) return res.status(404).json({ erreur: 'Paiement introuvable' });
  if (req.paiement.statut === 'payé') return res.status(409).json({ erreur: 'Déjà payé le ' + req.paiement.datePaiement });
  next();
}

// POST /paiements — créer une cotisation (admin).
// Le client envoie { joueurId, mois, montant }, par exemple { "joueurId": 2, "mois": "2027-02", "montant": 1000 }.
router.post('/', verifierRole('admin'), verifierCotisation, (req, res) => {
  const { joueurId, mois, montant } = req.body;
  const paiement = { id: db.prochainId++, joueurId, mois, montant, statut: 'à payer', datePaiement: null };
  db.paiements.push(paiement);
  res.status(201).json(paiement);
});

// PUT /paiements/:id — corriger une cotisation à payer (admin).
// Elle redevient « à payer » : c'est aussi comme ça que l'admin refuse une déclaration, s'il n'a rien reçu.
router.put('/:id', verifierRole('admin'), trouverNonPaye, verifierCotisation, (req, res) => {
  const { joueurId, mois, montant } = req.body;
  res.json(Object.assign(req.paiement, { joueurId, mois, montant, statut: 'à payer' }));
});

// DELETE /paiements/:id — supprimer une cotisation à payer (admin).
router.delete('/:id', verifierRole('admin'), trouverNonPaye, (req, res) => {
  db.paiements.splice(db.paiements.indexOf(req.paiement), 1);
  res.status(204).send();
});

// PUT /paiements/:id/declarer — le joueur dit qu'il a payé. L'admin doit encore confirmer.
// On cherche aussi avec l'id du token : un joueur ne peut pas déclarer la cotisation d'un autre.
router.put('/:id/declarer', (req, res) => {
  const paiement = db.paiements.find(p => p.id === Number(req.params.id) && p.joueurId === req.utilisateur.id);
  if (!paiement) return res.status(404).json({ erreur: 'Paiement introuvable' });
  if (paiement.statut !== 'à payer') return res.status(409).json({ erreur: 'Cotisation déjà déclarée ou payée' });
  paiement.statut = 'déclaré';
  res.json(paiement);
});

// PUT /paiements/:id/payer — marquer payé (admin), quand le joueur a donné l'argent au club.
router.put('/:id/payer', verifierRole('admin'), trouverNonPaye, (req, res) => {
  const { paiement } = req;
  paiement.statut = 'payé';
  // toISOString() donne "2027-01-05T08:30:00.000Z" : on garde les 10 premiers caractères.
  paiement.datePaiement = new Date().toISOString().slice(0, 10);
  res.json(paiement);
});

module.exports = router;
