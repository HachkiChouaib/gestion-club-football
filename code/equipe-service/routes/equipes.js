// routes/equipes.js — le CRUD des équipes.
// Lire : tout utilisateur connecté. Créer, modifier, supprimer : admin seulement.

const express = require('express');
const router = express.Router();
const { db, ANNEE_MIN } = require('../data/club');
const { verifierToken, verifierRole } = require('../verifierToken');

// Toutes les routes de ce fichier exigent un token valide.
router.use(verifierToken);

// erreurEquipe : renvoie un message si les données sont fausses, sinon null.
// id : l'équipe en cours de modification, pour ne pas la comparer à elle-même.
function erreurEquipe({ nom, categorie }, id) {
  if (typeof nom !== 'string' || !nom.trim()) return 'nom est obligatoire';
  if (!Object.keys(ANNEE_MIN).includes(categorie)) return 'categorie doit être ' + Object.keys(ANNEE_MIN).join(', ');
  if (db.equipes.some(e => e.id !== id && e.nom.toLowerCase() === nom.trim().toLowerCase())) return 'Ce nom existe déjà';
  if (db.joueurs.some(j => j.equipeId === id && j.anneeNaissance < ANNEE_MIN[categorie])) return 'Des joueurs de cette équipe sont trop âgés pour ' + categorie;
  return null;
}

// GET /equipes — lister. Filtre possible : /equipes?categorie=U17
router.get('/', (req, res) => {
  const { categorie } = req.query;
  res.json(categorie ? db.equipes.filter(e => e.categorie === categorie) : db.equipes);
});

// GET /equipes/:id — une équipe avec ses joueurs.
router.get('/:id', (req, res) => {
  const equipe = db.equipes.find(e => e.id === Number(req.params.id));
  if (!equipe) return res.status(404).json({ erreur: 'Équipe introuvable' });
  res.json({ ...equipe, joueurs: db.joueurs.filter(j => j.equipeId === equipe.id) });
});

// POST /equipes — créer (admin). Le client envoie { nom, categorie }.
router.post('/', verifierRole('admin'), (req, res) => {
  const erreur = erreurEquipe(req.body);
  if (erreur) return res.status(400).json({ erreur });
  const equipe = { id: db.prochainIdEquipe++, nom: req.body.nom.trim(), categorie: req.body.categorie };
  db.equipes.push(equipe);
  res.status(201).json(equipe);
});

// PUT /equipes/:id — remplacer (admin).
router.put('/:id', verifierRole('admin'), (req, res) => {
  const equipe = db.equipes.find(e => e.id === Number(req.params.id));
  if (!equipe) return res.status(404).json({ erreur: 'Équipe introuvable' });
  const erreur = erreurEquipe(req.body, equipe.id);
  if (erreur) return res.status(400).json({ erreur });
  equipe.nom = req.body.nom.trim();
  equipe.categorie = req.body.categorie;
  res.json(equipe);
});

// DELETE /equipes/:id — supprimer (admin). Refusé si l'équipe a encore des joueurs.
router.delete('/:id', verifierRole('admin'), (req, res) => {
  const index = db.equipes.findIndex(e => e.id === Number(req.params.id));
  if (index === -1) return res.status(404).json({ erreur: 'Équipe introuvable' });
  if (db.joueurs.some(j => j.equipeId === db.equipes[index].id)) {
    // 409 (Conflict) : sinon ses joueurs pointeraient vers une équipe qui n'existe plus.
    return res.status(409).json({ erreur: 'Cette équipe a encore des joueurs' });
  }
  db.equipes.splice(index, 1);
  res.status(204).send();
});

module.exports = router;
