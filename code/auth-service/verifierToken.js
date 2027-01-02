// verifierToken.js — les deux gardiens des routes protégées.
// Ce service ne connaît pas les mots de passe : il vérifie seulement la signature du token.
// Il n'appelle pas auth-service : la même clé SECRET suffit pour vérifier le token.

const jwt = require('jsonwebtoken');

// SECRET : la clé qui signe les tokens. Elle doit être LA MÊME dans les 3 services.
// En production, elle vient de la variable d'environnement JWT_SECRET.
const SECRET = process.env.JWT_SECRET || 'secret-dev-academie';

// 1er gardien : qui es-tu ? 401 si le token est absent, faux ou expiré.
// Le token arrive dans le header Authorization : "Bearer <token>".
function verifierToken(req, res, next) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    return res.status(401).json({ erreur: 'Token manquant' });
  }
  try {
    // jwt.verify contrôle la signature et la date d'expiration.
    // On range l'utilisateur { id, nom, email, role } dans req.utilisateur.
    req.utilisateur = jwt.verify(header.split(' ')[1], SECRET);
  } catch (err) {
    return res.status(401).json({ erreur: 'Token invalide' });
  }
  next();
}

// 2e gardien : as-tu le droit ? 403 si le rôle ne suffit pas.
// Exemple : verifierRole('admin') renvoie un middleware qui n'accepte que les admins.
function verifierRole(...rolesAutorises) {
  return (req, res, next) => {
    if (!rolesAutorises.includes(req.utilisateur.role)) {
      return res.status(403).json({ erreur: 'Accès réservé : ' + rolesAutorises.join(', ') });
    }
    next();
  };
}

module.exports = { verifierToken, verifierRole };
