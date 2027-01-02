// routes/joueurs.js — le CRUD des joueurs.
// Lire : tout utilisateur connecté. Créer, modifier, supprimer : admin seulement.

const express = require('express');
const router = express.Router();
const { db, ANNEE_MIN, POSTES } = require('../data/club');
const { verifierToken, verifierRole } = require('../verifierToken');

// Toutes les routes de ce fichier exigent un token valide.
router.use(verifierToken);

// erreurJoueur : renvoie un message si les données sont fausses, sinon null.
// id : le joueur en cours de modification, pour ne pas le comparer à lui-même.
function erreurJoueur({ compteId, nom, numero, poste, anneeNaissance, equipeId }, id) {
  // Pas de joueur sans compte : la personne s'inscrit d'abord sur auth-service.
  if (!Number.isInteger(compteId) || compteId < 1) return 'compteId est obligatoire : un joueur doit avoir un compte';
  if (typeof nom !== 'string' || !nom.trim()) return 'nom est obligatoire';
  if (!Number.isInteger(numero) || numero < 1 || numero > 99) return 'numero doit être entre 1 et 99';
  if (!POSTES.includes(poste)) return 'poste doit être ' + POSTES.join(', ');
  const equipe = db.equipes.find(e => e.id === equipeId);
  if (!equipe) return 'equipeId ne correspond à aucune équipe';
  if (!Number.isInteger(anneeNaissance) || anneeNaissance < 1900 || anneeNaissance > new Date().getFullYear()) return 'anneeNaissance est obligatoire, par exemple 2010';
  if (anneeNaissance < ANNEE_MIN[equipe.categorie]) return `Né en ${anneeNaissance} : trop âgé pour ${equipe.categorie}`;
  const pris = db.joueurs.find(j => j.id !== id && j.equipeId === equipeId && j.numero === numero);
  if (pris) return `Le ${numero} est déjà pris par ${pris.nom}`;
  const double = db.joueurs.find(j => j.id !== id && j.compteId === compteId);
  if (double) return `Ce compte est déjà dans une équipe : ${double.nom}`;
  return null;
}

// On ne garde que les champs prévus : le client ne peut pas envoyer son propre id.
const champs = ({ compteId, nom, numero, poste, anneeNaissance, equipeId }) => ({ compteId, nom: nom.trim(), numero, poste, anneeNaissance, equipeId });

// GET /joueurs — lister. Filtre possible : /joueurs?equipeId=2
router.get('/', (req, res) => {
  const { equipeId } = req.query;
  res.json(equipeId ? db.joueurs.filter(j => j.equipeId === Number(equipeId)) : db.joueurs);
});

// GET /joueurs/:id — un seul joueur.
router.get('/:id', (req, res) => {
  const joueur = db.joueurs.find(j => j.id === Number(req.params.id));
  if (!joueur) return res.status(404).json({ erreur: 'Joueur introuvable' });
  res.json(joueur);
});

// POST /joueurs — affecter un compte à une équipe (admin).
// Le client envoie { compteId, nom, numero, poste, anneeNaissance, equipeId }.
router.post('/', verifierRole('admin'), (req, res) => {
  const erreur = erreurJoueur(req.body);
  if (erreur) return res.status(400).json({ erreur });
  const joueur = { id: db.prochainIdJoueur++, ...champs(req.body) };
  db.joueurs.push(joueur);
  res.status(201).json(joueur);
});

// PUT /joueurs/:id — remplacer (admin). Changer equipeId = changer le joueur d'équipe.
router.put('/:id', verifierRole('admin'), (req, res) => {
  const joueur = db.joueurs.find(j => j.id === Number(req.params.id));
  if (!joueur) return res.status(404).json({ erreur: 'Joueur introuvable' });
  const erreur = erreurJoueur(req.body, joueur.id);
  if (erreur) return res.status(400).json({ erreur });
  // Object.assign copie les nouvelles valeurs dans le joueur existant.
  Object.assign(joueur, champs(req.body));
  res.json(joueur);
});

// DELETE /joueurs/:id — supprimer (admin).
router.delete('/:id', verifierRole('admin'), (req, res) => {
  const index = db.joueurs.findIndex(j => j.id === Number(req.params.id));
  if (index === -1) return res.status(404).json({ erreur: 'Joueur introuvable' });
  db.joueurs.splice(index, 1);
  // 204 (No Content) : supprimé, rien à renvoyer.
  res.status(204).send();
});

module.exports = router;
