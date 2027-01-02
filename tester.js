// tester.js — teste toutes les routes des 3 services, avec les bons codes HTTP.
// 1. Démarre les 3 services.  2. Lance : node tester.js
// Redémarre les services après ce test : il ajoute et supprime des données.

const AUTH = 'http://localhost:3001', EQUIPE = 'http://localhost:3002', PAIEMENT = 'http://localhost:3003';
let ok = 0, rate = 0;

// appel : envoie une requête et vérifie le code de statut attendu.
async function appel(titre, attendu, methode, url, { token, corps } = {}) {
  const reponse = await fetch(url, {
    method: methode,
    headers: { 'Content-Type': 'application/json', ...(token && { Authorization: 'Bearer ' + token }) },
    // Un texte part tel quel : il sert à envoyer du JSON invalide.
    body: typeof corps === 'string' ? corps : corps && JSON.stringify(corps)
  });
  const texte = await reponse.text();
  const bon = reponse.status === attendu;
  bon ? ok++ : rate++;
  console.log(`${bon ? 'OK  ' : 'RATÉ'} ${reponse.status} ${methode.padEnd(6)} ${url.replace('http://localhost', '')}  ${titre}${bon ? '' : `  (attendu ${attendu}) ${texte}`}`);
  return texte ? JSON.parse(texte) : null;
}
function verifie(titre, condition) {
  condition ? ok++ : rate++;
  console.log(`${condition ? 'OK  ' : 'RATÉ'}            ${titre}`);
}

(async () => {
  console.log('\n--- auth-service (3001)');
  const email = `test${Date.now()}@academie.ma`;
  const compte = await appel('inscription', 201, 'POST', AUTH + '/register', { corps: { nom: 'Test', email, motDePasse: 'secret123', role: 'joueur' } });
  verifie('le mot de passe n\'est jamais renvoyé', !('motDePasse' in compte));
  await appel('email déjà utilisé', 409, 'POST', AUTH + '/register', { corps: { nom: 'Test', email: email.toUpperCase(), motDePasse: 'x', role: 'joueur' } });
  await appel('champ manquant', 400, 'POST', AUTH + '/register', { corps: { nom: 'Test' } });
  await appel('email invalide', 400, 'POST', AUTH + '/register', { corps: { nom: 'Test', email: 'abc', motDePasse: 'x', role: 'joueur' } });
  await appel('rôle inconnu', 400, 'POST', AUTH + '/register', { corps: { nom: 'T', email: 'z@z.ma', motDePasse: 'x', role: 'chef' } });
  await appel('JSON invalide', 400, 'POST', AUTH + '/login', { corps: '{"email":' });
  await appel('route inconnue', 404, 'GET', AUTH + '/inconnue');
  await appel('mauvais mot de passe', 401, 'POST', AUTH + '/login', { corps: { email, motDePasse: 'faux' } });
  const admin = (await appel('connexion admin', 200, 'POST', AUTH + '/login', { corps: { email: 'admin@academie.ma', motDePasse: 'admin123' } })).token;
  const joueur = (await appel('connexion joueur', 200, 'POST', AUTH + '/login', { corps: { email: 'karim@academie.ma', motDePasse: 'joueur123' } })).token;
  await appel('comptes sans token', 401, 'GET', AUTH + '/comptes');
  await appel('un joueur ne voit pas les comptes', 403, 'GET', AUTH + '/comptes', { token: joueur });
  const comptes = await appel('l\'admin voit les comptes', 200, 'GET', AUTH + '/comptes', { token: admin });
  verifie('le compte créé est dans le tableau', comptes.some(c => c.id === compte.id && c.email === email));
  verifie('aucun mot de passe dans la liste', comptes.every(c => !('motDePasse' in c)));
  const oubli = AUTH + '/comptes/' + compte.id + '/mot-de-passe', nouveau = { motDePasse: 'nouveau123' };
  await appel('mot de passe oublié : sans token', 401, 'PUT', oubli, { corps: nouveau });
  await appel('un joueur ne change pas un mot de passe', 403, 'PUT', oubli, { token: joueur, corps: nouveau });
  await appel('nouveau mot de passe trop court', 400, 'PUT', oubli, { token: admin, corps: { motDePasse: 'court' } });
  await appel('compte introuvable', 404, 'PUT', AUTH + '/comptes/9999/mot-de-passe', { token: admin, corps: nouveau });
  await appel('le compte d\'un admin est protégé', 403, 'PUT', AUTH + '/comptes/1/mot-de-passe', { token: admin, corps: nouveau });
  await appel('l\'admin donne un nouveau mot de passe', 200, 'PUT', oubli, { token: admin, corps: nouveau });
  await appel('l\'ancien mot de passe est refusé', 401, 'POST', AUTH + '/login', { corps: { email, motDePasse: 'secret123' } });
  await appel('un joueur ne modifie pas un compte', 403, 'PUT', AUTH + '/comptes/' + compte.id, { token: joueur, corps: { nom: 'Test', email } });
  await appel('email d\'un autre compte', 409, 'PUT', AUTH + '/comptes/' + compte.id, { token: admin, corps: { nom: 'Test', email: 'karim@academie.ma' } });
  const corrige = await appel('modifier un compte', 200, 'PUT', AUTH + '/comptes/' + compte.id, { token: admin, corps: { nom: 'Test Corrigé', email } });
  verifie('le nom est changé', corrige.nom === 'Test Corrigé' && corrige.id === compte.id);
  await appel('le compte d\'un admin ne se supprime pas', 403, 'DELETE', AUTH + '/comptes/1', { token: admin });
  const passager = await appel('inscription d\'un autre joueur', 201, 'POST', AUTH + '/register', { corps: { nom: 'Passager', email: 'p' + email, motDePasse: 'secret123' } });
  await appel('supprimer un compte', 204, 'DELETE', AUTH + '/comptes/' + passager.id, { token: admin });
  await appel('compte déjà supprimé', 404, 'DELETE', AUTH + '/comptes/' + passager.id, { token: admin });
  await appel('le nouveau marche', 200, 'POST', AUTH + '/login', { corps: { email, ...nouveau } });

  console.log('\n--- equipe-service (3002)');
  await appel('sans token', 401, 'GET', EQUIPE + '/joueurs');
  await appel('token modifié', 401, 'GET', EQUIPE + '/joueurs', { token: joueur.slice(0, -4) + 'aaaa' });
  await appel('un joueur peut lire', 200, 'GET', EQUIPE + '/joueurs', { token: joueur });
  const equipe = await appel('créer une équipe', 201, 'POST', EQUIPE + '/equipes', { token: admin, corps: { nom: 'Test U15 ' + Date.now(), categorie: 'U15' } });
  const j = { nom: 'Amine Skalli', numero: 2, poste: 'Défenseur', anneeNaissance: 2013, equipeId: equipe.id, compteId: compte.id };
  await appel('un joueur ne peut pas créer', 403, 'POST', EQUIPE + '/joueurs', { token: joueur, corps: j });
  const cree = await appel('créer un joueur', 201, 'POST', EQUIPE + '/joueurs', { token: admin, corps: j });
  await appel('pas de joueur sans compte', 400, 'POST', EQUIPE + '/joueurs', { token: admin, corps: { ...j, numero: 4, compteId: undefined } });
  await appel('un compte = un seul joueur', 400, 'POST', EQUIPE + '/joueurs', { token: admin, corps: { ...j, numero: 4 } });
  await appel('numéro déjà pris', 400, 'POST', EQUIPE + '/joueurs', { token: admin, corps: { ...j, nom: 'Autre' } });
  await appel('trop âgé pour U15', 400, 'POST', EQUIPE + '/joueurs', { token: admin, corps: { ...j, numero: 3, anneeNaissance: 2005 } });
  const change = await appel('modifier un joueur', 200, 'PUT', `${EQUIPE}/joueurs/${cree.id}`, { token: admin, corps: { ...j, numero: 7 } });
  verifie('le numéro est bien 7', change.numero === 7 && change.id === cree.id);
  await appel('équipe pas vide', 409, 'DELETE', `${EQUIPE}/equipes/${equipe.id}`, { token: admin });
  await appel('supprimer un joueur', 204, 'DELETE', `${EQUIPE}/joueurs/${cree.id}`, { token: admin });
  await appel('joueur introuvable', 404, 'GET', `${EQUIPE}/joueurs/${cree.id}`, { token: admin });
  await appel('modifier une équipe', 200, 'PUT', `${EQUIPE}/equipes/${equipe.id}`, { token: admin, corps: { nom: equipe.nom, categorie: 'U17' } });
  await appel('supprimer une équipe', 204, 'DELETE', `${EQUIPE}/equipes/${equipe.id}`, { token: admin });
  await appel('liste des équipes', 200, 'GET', EQUIPE + '/equipes', { token: joueur });
  const u17 = await appel('filtre par catégorie', 200, 'GET', EQUIPE + '/equipes?categorie=U17', { token: joueur });
  verifie('seulement des équipes U17', u17.length > 0 && u17.every(e => e.categorie === 'U17'));
  const seniors = await appel('filtre par équipe', 200, 'GET', EQUIPE + '/joueurs?equipeId=1', { token: joueur });
  verifie('seulement des joueurs de l\'équipe 1', seniors.length > 0 && seniors.every(j => j.equipeId === 1));

  console.log('\n--- paiement-service (3003)');
  await appel('sans token', 401, 'GET', PAIEMENT + '/paiements/mes-paiements');
  const miens = await appel('mes paiements', 200, 'GET', PAIEMENT + '/paiements/mes-paiements', { token: joueur });
  verifie('le joueur voit seulement les siens', miens.length > 0 && miens.every(p => p.joueurId === 2));
  await appel('un joueur ne voit pas tout', 403, 'GET', PAIEMENT + '/paiements', { token: joueur });
  await appel('l\'admin voit tout', 200, 'GET', PAIEMENT + '/paiements', { token: admin });
  const filtre = await appel('filtre par joueur', 200, 'GET', PAIEMENT + '/paiements?joueurId=2', { token: admin });
  verifie('seulement les cotisations du compte 2', filtre.length > 0 && filtre.every(p => p.joueurId === 2));
  await appel('un joueur ne peut pas créer', 403, 'POST', PAIEMENT + '/paiements', { token: joueur, corps: { joueurId: 2, mois: '2027-02', montant: 1000 } });
  const p = await appel('créer une cotisation', 201, 'POST', PAIEMENT + '/paiements', { token: admin, corps: { joueurId: compte.id, mois: '2027-02', montant: 800 } });
  await appel('même mois deux fois', 409, 'POST', PAIEMENT + '/paiements', { token: admin, corps: { joueurId: compte.id, mois: '2027-02', montant: 800 } });
  await appel('mois faux', 400, 'POST', PAIEMENT + '/paiements', { token: admin, corps: { joueurId: 2, mois: '2027-13', montant: 800 } });
  await appel('mois dans un tableau', 400, 'POST', PAIEMENT + '/paiements', { token: admin, corps: { joueurId: 2, mois: ['2027-01'], montant: 800 } });
  const juste = await appel('corriger une cotisation', 200, 'PUT', PAIEMENT + '/paiements/' + p.id, { token: admin, corps: { joueurId: compte.id, mois: '2027-02', montant: 900 } });
  verifie('le montant est changé, elle reste à payer', juste.montant === 900 && juste.statut === 'à payer');
  await appel('un joueur ne peut pas marquer payé', 403, 'PUT', `${PAIEMENT}/paiements/${p.id}/payer`, { token: joueur });
  const paye = await appel('marquer payé', 200, 'PUT', `${PAIEMENT}/paiements/${p.id}/payer`, { token: admin });
  verifie('statut payé avec une date', paye.statut === 'payé' && Boolean(paye.datePaiement));
  await appel('déjà payé', 409, 'PUT', `${PAIEMENT}/paiements/${p.id}/payer`, { token: admin });

  await appel('une cotisation payée ne change plus', 409, 'PUT', PAIEMENT + '/paiements/' + p.id, { token: admin, corps: { joueurId: compte.id, mois: '2027-02', montant: 1 } });
  await appel('une cotisation payée ne se supprime pas', 409, 'DELETE', PAIEMENT + '/paiements/' + p.id, { token: admin });
  const erreur = await appel('créer une cotisation par erreur', 201, 'POST', PAIEMENT + '/paiements', { token: admin, corps: { joueurId: compte.id, mois: '2027-03', montant: 800 } });
  await appel('la supprimer', 204, 'DELETE', PAIEMENT + '/paiements/' + erreur.id, { token: admin });

  // Le joueur déclare, puis l'admin refuse : la cotisation redevient à payer.
  const avril = { joueurId: 2, mois: '2027-04', montant: 1000 };
  const due = await appel('cotisation du joueur', 201, 'POST', PAIEMENT + '/paiements', { token: admin, corps: avril });
  const declaree = await appel('le joueur déclare avoir payé', 200, 'PUT', `${PAIEMENT}/paiements/${due.id}/declarer`, { token: joueur });
  verifie('déclaré, mais pas encore payé', declaree.statut === 'déclaré' && !declaree.datePaiement);
  await appel('déjà déclaré', 409, 'PUT', `${PAIEMENT}/paiements/${due.id}/declarer`, { token: joueur });
  await appel('déclarer pour un autre joueur', 404, 'PUT', PAIEMENT + '/paiements/4/declarer', { token: joueur });
  const refusee = await appel('l\'admin n\'a rien reçu', 200, 'PUT', PAIEMENT + '/paiements/' + due.id, { token: admin, corps: avril });
  verifie('elle redevient à payer', refusee.statut === 'à payer');
  await appel('la supprimer', 204, 'DELETE', PAIEMENT + '/paiements/' + due.id, { token: admin });

  console.log(`\n${ok} réussis, ${rate} ratés`);
  process.exit(rate ? 1 : 0);
})().catch(err => {
  console.error('\nUn service ne répond pas. Démarre les 3 services, puis relance.', err.cause?.code || err.message);
  process.exit(1);
});
