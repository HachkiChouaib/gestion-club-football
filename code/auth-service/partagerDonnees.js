// partagerDonnees.js — utile seulement pour la version en ligne, sur Vercel.
// Vercel lance plusieurs copies du service, et chaque copie a sa propre mémoire.
// Sans partage, un compte créé dans une copie n'existe pas dans les autres.
// Avec Node, Docker ou Kubernetes, il y a une seule copie : ce fichier ne change rien.

const { getCache } = require('@vercel/functions');

// Si le partage tombe en panne, le service continue avec sa propre mémoire.
const signaler = err => console.error('Partage impossible :', err.message);

// nom : le nom des données partagées. db : l'objet du dossier data/, avec ses tableaux.
// Limite : si deux personnes changent les mêmes données dans les 2 mêmes secondes, un changement peut se perdre.
// Avec beaucoup d'utilisateurs, il faut une vraie base de données.
module.exports = (nom, db) => async (req, res, next) => {
  if (!process.env.VERCEL) return next();
  const partage = getCache();
  // VERCEL_URL change à chaque mise en ligne : une nouvelle version repart des données de départ.
  const cle = nom + '@' + process.env.VERCEL_URL;
  const lire = cle => partage.get(cle).catch(signaler);
  const ecrire = (cle, texte, options) => partage.set(cle, texte, options).catch(signaler);

  // 1. Avant la route : on reprend les données les plus récentes, enregistrées par n'importe quelle copie.
  // Le cache peut renvoyer une ancienne version pendant 2 secondes. Le navigateur garde donc, dans un cookie,
  // la date de la dernière version qu'il a vue : cette version a sa propre clé, toujours à jour.
  const vue = req.headers.cookie?.match(new RegExp(nom + '=(\\d+)'))?.[1];
  for (const texte of await Promise.all([lire(cle), vue && lire(cle + '#' + vue)])) {
    const recu = texte && JSON.parse(texte);
    if (recu && recu.date > (db.date || 0)) Object.assign(db, recu); // jamais de retour en arrière
  }

  // 2. Après la route : si les données ont changé, on les enregistre AVANT d'envoyer la réponse.
  const avant = JSON.stringify(db), envoyer = res.send;
  res.send = async corps => {
    if (JSON.stringify(db) !== avant) {
      db.date = Date.now();
      const apres = JSON.stringify(db);
      await Promise.all([ecrire(cle, apres), ecrire(cle + '#' + db.date, apres, { ttl: 60 })]); // ttl : effacée après 60 secondes
    }
    if (db.date) res.cookie(nom, db.date, { httpOnly: true, secure: true, sameSite: 'lax' });
    envoyer.call(res, corps);
  };
  next();
};
