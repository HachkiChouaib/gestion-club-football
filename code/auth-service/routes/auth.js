// routes/auth.js — inscription, connexion et gestion des comptes par l'admin.

const express = require('express');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const router = express.Router();
const db = require('../data/comptes');
const { verifierToken, verifierRole } = require('../verifierToken');

// SECRET : la clé qui signe les tokens. La même dans les 3 services.
const SECRET = process.env.JWT_SECRET || 'secret-dev-academie';
const ROLES = ['admin', 'joueur'];

// Le mot de passe, même haché, ne sort jamais du service : on renvoie seulement ces 4 champs.
const sansMotDePasse = ({ id, nom, email, role }) => ({ id, nom, email, role });

// La forme attendue d'un email : du texte, un @, du texte, un point, du texte. Sans espace.
const FORME_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const estVide = champ => typeof champ !== 'string' || !champ.trim();

// trouverJoueur : le compte demandé dans l'adresse. Sinon, envoie l'erreur et ne renvoie rien.
// Un admin gère les comptes des joueurs, pas celui d'un autre admin.
function trouverJoueur(req, res) {
  const compte = db.comptes.find(c => c.id === Number(req.params.id));
  if (!compte) res.status(404).json({ erreur: 'Compte introuvable' });
  else if (compte.role === 'admin') res.status(403).json({ erreur: 'Le compte d\'un admin est protégé' });
  else return compte;
}

// POST /register — créer un compte.
// Le client envoie { nom, email, motDePasse, role }.
router.post('/register', async (req, res) => {
  const { nom, email, motDePasse, role = 'joueur' } = req.body;
  // On vérifie que chaque champ est bien du texte, et pas vide.
  if ([nom, email, motDePasse].some(estVide)) {
    return res.status(400).json({ erreur: 'nom, email et motDePasse sont obligatoires' });
  }
  if (!FORME_EMAIL.test(email.trim())) {
    return res.status(400).json({ erreur: 'email doit être comme nom@academie.ma' });
  }
  if (!ROLES.includes(role)) {
    return res.status(400).json({ erreur: 'role doit être admin ou joueur' });
  }
  // On hache AVANT de chercher l'email : rien ne peut s'intercaler entre la recherche et l'ajout.
  // 10 = le coût du hachage. Haché = on ne peut pas retrouver le mot de passe d'origine.
  const motDePasseHache = await bcrypt.hash(motDePasse, 10);
  const emailPropre = email.trim().toLowerCase();
  if (db.comptes.some(c => c.email === emailPropre)) {
    // 409 (Conflict) : cet email a déjà un compte.
    return res.status(409).json({ erreur: 'Email déjà utilisé' });
  }
  const compte = { id: db.prochainId++, nom: nom.trim(), email: emailPropre, motDePasse: motDePasseHache, role };
  db.comptes.push(compte);
  // 201 (Created).
  res.status(201).json(sansMotDePasse(compte));
});

// POST /login — se connecter et recevoir un token JWT.
// Le client envoie { email, motDePasse }.
router.post('/login', async (req, res) => {
  const { email, motDePasse } = req.body;
  if (typeof email !== 'string' || typeof motDePasse !== 'string') {
    return res.status(400).json({ erreur: 'email et motDePasse sont obligatoires' });
  }
  const compte = db.comptes.find(c => c.email === email.trim().toLowerCase());
  // bcrypt.compare hache le mot de passe reçu et le compare à celui qui est stocké.
  // Même message dans les deux cas : on ne dit pas si c'est l'email ou le mot de passe qui est faux.
  if (!compte || !(await bcrypt.compare(motDePasse, compte.motDePasse))) {
    return res.status(401).json({ erreur: 'Email ou mot de passe incorrect' });
  }
  // jwt.sign crée le token. Il contient l'identité et le rôle, et expire après 1 heure.
  // Un JWT est lisible par tout le monde : on n'y met jamais le mot de passe.
  const token = jwt.sign(sansMotDePasse(compte), SECRET, { expiresIn: '1h' });
  res.json({ token });
});

// GET /comptes — le tableau des comptes. Pour l'admin seulement : il contient les emails.
router.get('/comptes', verifierToken, verifierRole('admin'), (req, res) => {
  res.json(db.comptes.map(sansMotDePasse));
});

// PUT /comptes/:id — corriger le nom ou l'email d'un joueur (admin).
// Le client envoie { nom, email }.
router.put('/comptes/:id', verifierToken, verifierRole('admin'), (req, res) => {
  const compte = trouverJoueur(req, res);
  if (!compte) return;
  const { nom, email } = req.body;
  if (estVide(nom) || estVide(email) || !FORME_EMAIL.test(email.trim())) {
    return res.status(400).json({ erreur: 'nom et email sont obligatoires, avec un email comme nom@academie.ma' });
  }
  const emailPropre = email.trim().toLowerCase();
  if (db.comptes.some(c => c.id !== compte.id && c.email === emailPropre)) {
    return res.status(409).json({ erreur: 'Email déjà utilisé' });
  }
  Object.assign(compte, { nom: nom.trim(), email: emailPropre });
  res.json(sansMotDePasse(compte));
});

// DELETE /comptes/:id — supprimer le compte d'un joueur (admin).
router.delete('/comptes/:id', verifierToken, verifierRole('admin'), (req, res) => {
  const compte = trouverJoueur(req, res);
  if (!compte) return;
  db.comptes.splice(db.comptes.indexOf(compte), 1);
  res.status(204).send();
});

// PUT /comptes/:id/mot-de-passe — un joueur a oublié son mot de passe : l'admin lui en donne un nouveau.
// L'ancien ne peut pas être retrouvé, car il est haché. On le remplace.
// Le token JWT de l'admin est vérifié avant : 401 sans token, 403 pour un joueur.
router.put('/comptes/:id/mot-de-passe', verifierToken, verifierRole('admin'), async (req, res) => {
  const { motDePasse } = req.body;
  if (typeof motDePasse !== 'string' || motDePasse.trim().length < 8) {
    return res.status(400).json({ erreur: 'motDePasse doit avoir au moins 8 caractères' });
  }
  const motDePasseHache = await bcrypt.hash(motDePasse, 10);
  const compte = trouverJoueur(req, res);
  if (!compte) return;
  compte.motDePasse = motDePasseHache;
  res.json(sansMotDePasse(compte));
});

module.exports = router;
