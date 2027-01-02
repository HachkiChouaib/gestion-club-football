// partagerDonnees.js — utile seulement pour la version en ligne, sur Vercel.
// Vercel lance plusieurs copies du service, et chaque copie a sa propre mémoire.
// Sans partage, un compte créé dans une copie n'existe pas dans les autres.
// Avec Node, Docker ou Kubernetes, il y a une seule copie : ce fichier ne change rien.

const { getCache } = require('@vercel/functions');

// Si le partage tombe en panne, le service continue avec sa propre mémoire.
const signaler = err => console.error('Partage impossible :', err.message);

// nom : le nom des données partagées. db : l'objet du dossier data/, avec ses tableaux.
// Limite : deux changements au même instant peuvent s'écraser. Avec beaucoup d'utilisateurs, il faut une vraie base de données.
module.exports = (nom, db) => async (req, res, next) => {
  if (!process.env.VERCEL) return next();
  const partage = getCache();
  // VERCEL_URL change à chaque mise en ligne : une nouvelle version repart des données de départ.
  const cle = nom + '@' + process.env.VERCEL_URL;

  // 1. Avant la route : on reprend les dernières données, enregistrées par n'importe quelle copie.
  const recu = await partage.get(cle).catch(signaler);
  if (recu) Object.assign(db, JSON.parse(recu));

  // 2. Après la route : si les données ont changé, on les enregistre AVANT d'envoyer la réponse.
  const avant = JSON.stringify(db), envoyer = res.send;
  res.send = async corps => {
    const apres = JSON.stringify(db);
    if (apres !== avant) await partage.set(cle, apres).catch(signaler);
    envoyer.call(res, corps);
  };
  next();
};
