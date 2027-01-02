// app.js — le site du club. Il affiche les écrans et appelle les 3 services avec le token.

// En ligne, les 3 services ont la même adresse. Sur l'ordinateur, chacun a son port.
const local = location.hostname === 'localhost';
const EQUIPE = local ? 'http://localhost:3002' : '';
const PAIEMENT = local ? 'http://localhost:3003' : '';

// Les données de la page. utilisateur = ce qui est écrit dans le token : { id, nom, email, role }.
let token = null, utilisateur = null;
let equipes = [], joueurs = [], paiements = [], comptes = [];
// Ce que l'utilisateur a choisi à l'écran.
let groupe = 'Senior', equipeId = null, statut = 'Toutes';

// ---------- Petits outils ----------

const el = id => document.getElementById(id);

// creer : fabrique un élément HTML. append met les textes comme du texte, jamais comme du HTML :
// un nom piégé comme <script> s'affiche, mais ne s'exécute pas.
function creer(balise, classe, ...contenu) {
  const element = document.createElement(balise);
  element.className = classe;
  element.append(...contenu);
  return element;
}

// bouton : crée un bouton. actif dit s'il est sélectionné (true / false), pour les boutons de choix.
function bouton(texte, classe, action, actif) {
  const b = creer('button', classe, texte);
  b.onclick = action;
  if (actif !== undefined) b.setAttribute('aria-pressed', actif);
  return b;
}

// remplir : remplace le contenu d'un bloc, et garde la position du clavier sur les boutons de choix.
function remplir(id, elements) {
  const rang = [...el(id).children].indexOf(document.activeElement);
  el(id).replaceChildren(...elements);
  el(id).children[rang]?.focus();
}

const ligne = (...cellules) => creer('tr', '', ...cellules.map(c => creer('td', '', c)));
// 1000 devient '1 000'. L'espace fin du navigateur se voit mal : on met un espace normal, insécable.
const argent = n => n.toLocaleString('fr-FR').replace(/\s/g, '\u00a0');
const groupeDe = equipe => equipe.categorie === 'Senior' ? 'Senior' : 'Junior';
// Le nom écrit au dos du maillot : 'Karim Lahlou' devient 'Lahlou'.
const nomDeFamille = joueur => joueur.nom.split(' ').slice(1).join(' ') || joueur.nom;

// '2027-01' devient 'Janvier 2027'.
function moisEnTexte(mois) {
  const texte = new Date(mois + '-01T00:00').toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' });
  return texte[0].toUpperCase() + texte.slice(1);
}

// annoncer : un message en bas de l'écran, pendant 5 secondes.
let minuteur;
function annoncer(texte) {
  el('annonce').textContent = texte;
  clearTimeout(minuteur);
  minuteur = setTimeout(() => el('annonce').textContent = '', 5000);
}

// ---------- Parler aux services ----------

// appel : envoie une requête avec le token, et renvoie les données reçues.
// Si le service répond une erreur, son message est affiché à l'utilisateur.
async function appel(url, methode = 'GET', corps) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = 'Bearer ' + token;
  const reponse = await fetch(url, { method: methode, headers, body: corps && JSON.stringify(corps) })
    .catch(() => { throw new Error('Un service ne répond pas. Vérifie que les 3 services sont démarrés.'); });
  if (reponse.status === 204) return null; // supprimé : rien à lire
  const donnees = await reponse.json();
  // 401 pendant la visite : le token a expiré (1 heure), il faut se reconnecter.
  if (reponse.status === 401 && utilisateur) {
    fermerSession();
    donnees.erreur = 'Ta session est terminée : reconnecte-toi.';
    annoncer(donnees.erreur);
  }
  if (!reponse.ok) throw new Error(donnees.erreur);
  return donnees;
}

// lireToken : la partie du milieu d'un JWT est lisible par tous. Elle contient l'id, le nom et le rôle.
function lireToken(jwt) {
  const texte = atob(jwt.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'));
  return JSON.parse(new TextDecoder().decode(Uint8Array.from(texte, c => c.charCodeAt(0))));
}

// ---------- Connexion ----------

// charger : demande les données aux 3 services, avec le même token. Seul l'admin voit tous les comptes.
async function charger(role) {
  const admin = role === 'admin';
  [equipes, joueurs, paiements, comptes] = await Promise.all([
    appel(EQUIPE + '/equipes'),
    appel(EQUIPE + '/joueurs'),
    appel(PAIEMENT + (admin ? '/paiements' : '/paiements/mes-paiements')),
    admin ? appel('/comptes') : []
  ]);
}

// ouvrirSession : garde le token, charge les données, puis montre le premier écran.
async function ouvrirSession(nouveauToken) {
  token = nouveauToken;
  try {
    const compte = lireToken(token);
    await charger(compte.role);
    utilisateur = compte;
    // sessionStorage garde le token si on recharge la page. Il est effacé quand on ferme l'onglet.
    sessionStorage.setItem('token', token);
    dessiner();
    afficher();
  } catch (err) {
    fermerSession();
    throw err;
  }
}

function fermerSession() {
  token = utilisateur = equipeId = null;
  sessionStorage.removeItem('token');
  for (const fenetre of document.querySelectorAll('dialog[open]')) fenetre.close();
  afficher();
}

async function connecter({ email, motDePasse }) {
  await ouvrirSession((await appel('/login', 'POST', { email, motDePasse })).token);
}

// ---------- Choisir l'écran ----------

// Chaque adresse (#effectif, #cotisations...) a un écran et un rôle. null = pas connecté.
const ECRANS = {
  '': null, maillot: null, connexion: null, inscription: null,
  effectif: 'joueur', 'mes-cotisations': 'joueur',
  equipes: 'admin', cotisations: 'admin', comptes: 'admin'
};

function afficher() {
  const role = utilisateur ? utilisateur.role : null;
  let page = location.hash.slice(1);
  // Écran inconnu ou interdit à ce rôle : on montre le premier écran autorisé.
  // C'est seulement pour l'affichage : la vraie protection est dans les services (401 et 403).
  if (ECRANS[page] !== role) page = { admin: 'equipes', joueur: 'effectif' }[role] || '';
  history.replaceState(null, '', '#' + page);

  const ecran = { '': 'accueil', connexion: 'entree', inscription: 'entree' }[page] || page;
  for (const e of document.querySelectorAll('.ecran')) e.hidden = e.id !== 'ecran-' + ecran;
  el('formConnexion').hidden = page !== 'connexion';
  el('formInscription').hidden = page !== 'inscription';
  el('barre').hidden = !role;
  document.body.classList.toggle('admin', role === 'admin');
  for (const lien of document.querySelectorAll('#barre nav a, .onglets a')) {
    lien.hidden = Boolean(lien.dataset.role) && lien.dataset.role !== role;
    lien.toggleAttribute('aria-current', lien.hash === '#' + page);
  }
  scrollTo(0, 0);
  montrer3D(page); // dans animation.js
}

// ---------- Dessiner les écrans ----------

function dessiner() {
  if (utilisateur.role === 'admin') {
    dessinerEquipes();
    dessinerCotisations();
    dessinerComptes();
  } else {
    dessinerEffectif();
    dessinerMesCotisations();
  }
}

// Le lien entre les services : compteId, l'id du compte, est gardé dans chaque joueur.
const joueurDuCompte = id => joueurs.find(j => j.compteId === id);
const nomEquipe = joueur => equipes.find(e => e.id === joueur.equipeId)?.nom;

// Le mois en cours, écrit comme dans paiement-service : '2027-01'.
function moisActuel() {
  const jour = new Date();
  return jour.getFullYear() + '-' + String(jour.getMonth() + 1).padStart(2, '0');
}

// Les 3 états d'une cotisation : la couleur et le texte. Le joueur déclare, puis l'admin confirme.
const ETATS = { 'à payer': ['du', 'À payer'], 'déclaré': ['attente', 'En attente'], 'payé': ['paye', 'Payé'] };

// etiquette : l'état d'une cotisation, avec un montant si on le donne.
function etiquette(statut, montant) {
  const [couleur, texte] = ETATS[statut];
  return creer('span', 'etiquette ' + couleur, montant ? texte + ' : ' + argent(montant) + ' MAD' : texte);
}

// etatCotisation : où en est un joueur, toutes ses cotisations ensemble.
// C'est la même étiquette pour l'admin et pour le joueur.
function etatCotisation(compteId) {
  const siennes = paiements.filter(p => p.joueurId === compteId);
  if (!siennes.length) return creer('span', '', 'Aucune');
  const statut = ['à payer', 'déclaré', 'payé'].find(s => siennes.some(p => p.statut === s));
  const total = siennes.filter(p => p.statut === statut).reduce((somme, p) => somme + p.montant, 0);
  return etiquette(statut, statut === 'payé' ? 0 : total);
}

function dessinerEffectif() {
  const moi = joueurDuCompte(utilisateur.id);
  el('maPlace').textContent = moi
    ? 'Tu joues en ' + nomEquipe(moi) + ', avec le numéro ' + moi.numero + '.'
    : 'Ton compte est créé. L\'admin du club va maintenant t\'affecter à une équipe.';
  // Le joueur voit tout de suite s'il a payé.
  el('maCotisation').hidden = !paiements.length;
  const lien = creer('a', 'bouton petit', 'Voir mes cotisations');
  lien.href = '#mes-cotisations';
  remplir('maCotisation', [creer('div', 'choix', creer('strong', '', 'Ta cotisation'), etatCotisation(utilisateur.id)), lien]);
  const possibles = equipes.filter(e => groupeDe(e) === groupe);
  const equipe = possibles.find(e => e.id === equipeId) || possibles[0];
  remplir('choixGroupe', ['Junior', 'Senior'].map(g =>
    bouton(g, 'bouton', () => { groupe = g; dessiner(); }, g === groupe)));
  remplir('choixEquipe', possibles.map(e =>
    bouton(e.nom, 'bouton petit', () => { equipeId = e.id; dessiner(); }, e === equipe)));
  el('infoEquipe').textContent = equipe ? 'Catégorie ' + equipe.categorie : 'Aucune équipe pour le moment.';
  const effectif = joueurs.filter(j => equipe && j.equipeId === equipe.id).sort((a, b) => a.numero - b.numero);
  remplir('cartes', effectif.map(carte));
}

// carte : copie le modèle écrit dans index.html, puis le remplit avec un joueur.
// Un clic ouvre sa fiche en 3D (dans animation.js).
function carte(joueur, rang, effectif) {
  const c = el('modeleCarte').content.cloneNode(true).firstElementChild;
  c.classList.add(joueur.poste); // la couleur dépend du poste
  c.onclick = () => ouvrirFiche(effectif, rang);
  c.querySelector('.dos').textContent = nomDeFamille(joueur);
  c.querySelector('.chiffre').textContent = joueur.numero;
  c.querySelector('.numero').textContent = joueur.numero;
  c.querySelector('.nom').textContent = joueur.nom;
  c.querySelector('.poste').textContent = joueur.poste;
  return c;
}

const reference = p => 'COT-' + p.mois + '-' + p.id;
const datePaiement = p => new Date(p.datePaiement + 'T00:00').toLocaleDateString('fr-FR');

function dessinerMesCotisations() {
  // Le mois le plus récent en premier. Le grand billet montre ce qu'il reste à payer, sinon le dernier mois.
  const miens = [...paiements].sort((a, b) => b.mois.localeCompare(a.mois));
  const p = miens.find(p => p.statut === 'à payer') || miens[0];
  el('monCompte').textContent = 'Ton compte est le n° ' + utilisateur.id + '.'
    + (p ? '' : ' Aucune cotisation pour le moment : c\'est l\'admin qui les crée.');
  el('billet').hidden = !p;
  if (p) {
    el('billet').className = 'billet ' + ETATS[p.statut][0];
    el('billetMois').textContent = moisEnTexte(p.mois);
    el('billetMontant').textContent = argent(p.montant);
    el('billetReference').textContent = reference(p);
    el('billetStatut').textContent = ETATS[p.statut][1];
    el('billetAide').textContent = {
      'à payer': 'Paye au club avec cette référence, puis clique sur « J\'ai payé ».',
      'déclaré': 'Tu as dit que tu as payé. L\'admin doit encore confirmer.',
      'payé': 'Payé le ' + datePaiement(p) + '.'
    }[p.statut];
  }
  remplir('mesPaiements', miens.map(p => ligne(moisEnTexte(p.mois), argent(p.montant) + ' MAD', etiquette(p.statut),
    creer('div', 'choix',
      ...(p.statut === 'à payer' ? [bouton('J\'ai payé', 'bouton petit rouge', evenement =>
        changerCotisation(p, evenement.target, '/declarer', 'C\'est noté. L\'admin va confirmer ton paiement.'))] : []),
      bouton(p.statut === 'payé' ? 'Voir le reçu' : 'Voir le billet', 'bouton petit', () => ouvrirRecu(p))))));
}

// ouvrirRecu : tout le détail d'une cotisation, dans une fenêtre.
function ouvrirRecu(p) {
  const moi = joueurDuCompte(utilisateur.id);
  const details = {
    Joueur: utilisateur.nom,
    Équipe: moi ? nomEquipe(moi) : 'Aucune',
    Mois: moisEnTexte(p.mois),
    Montant: argent(p.montant) + ' MAD',
    Référence: reference(p),
    Statut: ETATS[p.statut][1]
  };
  if (p.statut === 'payé') details['Payé le'] = datePaiement(p);
  el('titreRecu').textContent = p.statut === 'payé' ? 'Reçu de paiement' : 'Billet de cotisation';
  remplir('detailsRecu', Object.entries(details).map(([nom, valeur]) =>
    creer('p', 'ligne', creer('span', '', nom), creer('strong', '', valeur))));
  el('fenetreRecu').showModal();
}

function dessinerEquipes() {
  const equipe = equipes.find(e => e.id === equipeId); // aucune = tous les joueurs
  const nombre = id => joueurs.filter(j => j.equipeId === id).length;

  // Le menu noir : tous les joueurs, puis les équipes Junior et Senior.
  const choix = (id, ...contenu) => {
    const b = bouton('', '', () => { equipeId = id; dessiner(); }, id === (equipe ? equipe.id : null));
    b.append(...contenu.map(c => c instanceof Node ? c : creer('span', '', c)));
    return b;
  };
  const menu = [choix(null, 'Tous les joueurs', joueurs.length)];
  for (const g of ['Junior', 'Senior']) {
    menu.push(creer('h2', '', g));
    for (const e of equipes.filter(e => groupeDe(e) === g)) {
      menu.push(choix(e.id, e.nom, creer('span', 'categorie', e.categorie), nombre(e.id)));
    }
  }
  remplir('menuEquipes', menu);

  el('titreEquipe').textContent = equipe ? equipe.nom : 'Tous les joueurs';
  el('sousTitreEquipe').textContent = equipe ? 'Catégorie ' + equipe.categorie : '';
  el('actionsEquipe').hidden = !equipe;

  // La liste, filtrée par équipe, par nom ou numéro, et par poste.
  const mot = el('recherche').value.trim().toLowerCase(), poste = el('filtrePoste').value;
  const visibles = joueurs.filter(j =>
    (!equipe || j.equipeId === equipe.id) &&
    (!mot || j.nom.toLowerCase().includes(mot) || String(j.numero) === mot) &&
    (!poste || j.poste === poste)
  ).sort((a, b) => a.equipeId - b.equipeId || a.numero - b.numero);
  remplir('listeJoueurs', visibles.length ? visibles.map(j => {
    const tr = ligne(j.nom, j.numero, j.poste, j.anneeNaissance, etatCotisation(j.compteId), creer('div', 'choix',
      bouton('Modifier', 'bouton petit', () => ouvrirJoueur(j)),
      bouton('Supprimer', 'bouton petit danger', () => supprimer(j.nom, EQUIPE + '/joueurs/' + j.id, () => joueurs = joueurs.filter(x => x !== j)))));
    tr.cells[1].className = 'numero';
    return tr;
  }) : [ligne('Aucun joueur.')]);
}

// Une cotisation contient seulement le numéro du compte. Son nom est dans la liste de auth-service.
const nomCompte = id => comptes.find(c => c.id === id)?.nom || 'Compte n° ' + id;

function dessinerCotisations() {
  const somme = liste => argent(liste.reduce((total, p) => total + p.montant, 0));
  const avec = statut => paiements.filter(p => p.statut === statut);
  const declarees = avec('déclaré');
  el('reste').textContent = somme([...avec('à payer'), ...declarees]);
  el('encaisse').textContent = somme(avec('payé'));
  // Le compteur du menu : combien de joueurs disent avoir payé. C'est ce qui prévient l'admin.
  el('aConfirmer').hidden = !declarees.length;
  el('aConfirmer').textContent = declarees.length;
  el('aConfirmer').title = 'Paiements à confirmer';
  const listes = { Toutes: paiements, 'À confirmer': declarees, 'À payer': avec('à payer'), Payées: avec('payé') };
  remplir('choixStatut', Object.keys(listes).map(s =>
    bouton(s, 'bouton', () => { statut = s; dessiner(); }, s === statut)));
  // Chaque mois, l'admin crée en un clic les cotisations des joueurs qui n'en ont pas encore.
  const manquants = sansCotisation();
  el('cotisationsDuMois').hidden = !manquants.length;
  el('cotisationsDuMois').textContent = 'Créer celles de ' + moisEnTexte(moisActuel()).toLowerCase() + ' (' + manquants.length + ')';
  // Les paiements à confirmer sont en haut de la liste.
  const visibles = [...listes[statut]].sort((a, b) =>
    (b.statut === 'déclaré') - (a.statut === 'déclaré') || b.mois.localeCompare(a.mois) || a.joueurId - b.joueurId);
  remplir('listePaiements', visibles.length ? visibles.map(p =>
    ligne(nomCompte(p.joueurId), moisEnTexte(p.mois), argent(p.montant) + ' MAD', actionsCotisation(p))
  ) : [ligne('Aucune cotisation.')]);
}

// actionsCotisation : ce que l'admin peut faire, selon l'état de la cotisation.
function actionsCotisation(p) {
  if (p.statut === 'payé') return creer('span', 'etiquette paye', 'Payé au club');
  const payer = texte => bouton(texte, 'bouton petit rouge', evenement =>
    changerCotisation(p, evenement.target, '/payer', 'Cotisation payée.'));
  if (p.statut === 'déclaré') return creer('div', 'choix',
    creer('span', 'etiquette attente', 'Dit avoir payé'),
    payer('Confirmer'),
    // Corriger sans rien changer remet la cotisation « à payer ».
    bouton('Pas reçu', 'bouton petit', evenement => changerCotisation(p, evenement.target, '', 'La cotisation redevient à payer.',
      { joueurId: p.joueurId, mois: p.mois, montant: p.montant })));
  return creer('div', 'choix',
    payer('Marquer payé'),
    bouton('Modifier', 'bouton petit', () => ouvrirCotisation(p)),
    bouton('Supprimer', 'bouton petit danger', () => supprimer('la cotisation de ' + nomCompte(p.joueurId), PAIEMENT + '/paiements/' + p.id, () => paiements = paiements.filter(x => x !== p))));
}

function dessinerComptes() {
  remplir('listeComptes', [...comptes].sort((a, b) => a.id - b.id).map(c => {
    if (c.role === 'admin') return ligne(c.id, c.nom, c.email, c.role, '', '', '');
    const joueur = joueurDuCompte(c.id);
    return ligne(c.id, c.nom, c.email, c.role,
      joueur ? nomEquipe(joueur) : bouton('Affecter', 'bouton petit rouge', () => ouvrirJoueur(null, c.id)),
      etatCotisation(c.id),
      creer('div', 'choix',
        bouton('Modifier', 'bouton petit', () => ouvrirFenetre('fenetreCompte', c)),
        bouton('Mot de passe', 'bouton petit', () => ouvrirMotDePasse(c)),
        bouton('Supprimer', 'bouton petit danger', () => supprimerCompte(c))));
  }));
}

// ---------- Actions de l'admin ----------

// Un compte encore utilisé ne se supprime pas : il resterait un joueur ou une dette sans propriétaire.
function supprimerCompte(c) {
  if (joueurDuCompte(c.id)) return annoncer(c.nom + ' est dans une équipe : supprime d\'abord le joueur.');
  if (paiements.some(p => p.joueurId === c.id && p.statut !== 'payé')) return annoncer(c.nom + ' a une cotisation à payer.');
  supprimer(c.nom, '/comptes/' + c.id, () => comptes = comptes.filter(x => x !== c));
}

// ranger : remplace l'élément qui a le même id, ou l'ajoute s'il est nouveau.
const ranger = (liste, element) => [...liste.filter(x => x.id !== element.id), element];

// Les joueurs qui n'ont pas encore de cotisation pour le mois en cours.
const sansCotisation = () => joueurs.filter(j => !paiements.some(p => p.joueurId === j.compteId && p.mois === moisActuel()));

// creerCotisation : la cotisation du mois d'un joueur. Le prix dépend de son équipe.
async function creerCotisation(joueur) {
  const equipe = equipes.find(e => e.id === joueur.equipeId);
  const corps = { joueurId: joueur.compteId, mois: moisActuel(), montant: groupeDe(equipe) === 'Senior' ? 1000 : 800 };
  paiements = ranger(paiements, await appel(PAIEMENT + '/paiements', 'POST', corps));
}

async function creerCellesDuMois() {
  el('cotisationsDuMois').disabled = true;
  try {
    // Une par une : la suivante part quand la précédente est enregistrée.
    for (const joueur of sansCotisation()) await creerCotisation(joueur);
    annoncer('Cotisations de ' + moisEnTexte(moisActuel()).toLowerCase() + ' créées.');
  } catch (err) {
    annoncer(err.message);
  }
  el('cotisationsDuMois').disabled = false;
  if (utilisateur) dessiner();
}

// changerCotisation : le joueur déclare, ou l'admin confirme ou refuse. b est le bouton cliqué.
async function changerCotisation(p, b, action, message, corps) {
  b.disabled = true;
  try {
    paiements = ranger(paiements, await appel(PAIEMENT + '/paiements/' + p.id + action, 'PUT', corps));
    dessiner();
    annoncer(message);
  } catch (err) {
    b.disabled = false;
    annoncer(err.message);
  }
}

// supprimer : demande d'abord une confirmation. retirer enlève l'élément de la page.
function supprimer(nom, url, retirer) {
  const fenetre = el('fenetreConfirmation');
  el('question').textContent = 'Supprimer ' + nom + ' ?';
  fenetre.returnValue = '';
  fenetre.onclose = async () => {
    if (fenetre.returnValue !== 'oui') return;
    try {
      await appel(url, 'DELETE');
      retirer();
      dessiner();
      annoncer(nom + ' : supprimé.');
    } catch (err) {
      annoncer(err.message);
    }
  };
  fenetre.showModal();
}

// ouvrirFenetre : ouvre un formulaire, avec les valeurs de départ dans les champs.
function ouvrirFenetre(idFenetre, valeurs) {
  const form = el(idFenetre).querySelector('form');
  form.reset();
  form.querySelector('.erreur').textContent = '';
  for (const champ in valeurs) if (form.elements[champ]) form.elements[champ].value = valeurs[champ];
  el(idFenetre).showModal();
}

// Sans joueur, le formulaire affecte un compte à une équipe. Avec un joueur, il sert à le modifier.
// On choisit le joueur parmi les personnes inscrites qui n'ont pas encore d'équipe.
function ouvrirJoueur(joueur, compteId) {
  const libres = comptes.filter(c => c.role === 'joueur' && (!joueurDuCompte(c.id) || c.id === joueur?.compteId));
  if (!libres.length) return annoncer('Tous les inscrits ont déjà une équipe. Le nouveau joueur doit d\'abord créer son compte.');
  if (!equipes.length) return annoncer('Crée d\'abord une équipe.');
  el('titreJoueur').textContent = joueur ? 'Modifier le joueur' : 'Affecter un joueur';
  remplir('comptesLibres', libres.map(c => new Option(c.nom + ' (compte n° ' + c.id + ')', c.id)));
  remplir('equipesPossibles', equipes.map(e => new Option(e.nom + ' (' + e.categorie + ')', e.id)));
  ouvrirFenetre('fenetreJoueur', joueur || { id: '', compteId: compteId || libres[0].id, equipeId: equipeId || equipes[0].id });
}

function ouvrirEquipe(equipe) {
  el('titreFormEquipe').textContent = equipe ? 'Modifier l\'équipe' : 'Nouvelle équipe';
  ouvrirFenetre('fenetreEquipe', equipe || { id: '' });
}

function ouvrirCotisation(paiement) {
  el('titreCotisation').textContent = paiement ? 'Modifier la cotisation' : 'Nouvelle cotisation';
  remplir('comptesPossibles', comptes.filter(c => c.role === 'joueur').map(c => new Option(c.nom + ' (compte n° ' + c.id + ')', c.id)));
  ouvrirFenetre('fenetreCotisation', paiement || { id: '' });
}

function ouvrirMotDePasse(compte) {
  el('compteChoisi').textContent = compte.nom + ' (' + compte.email + ')';
  ouvrirFenetre('fenetreMotDePasse', { id: compte.id });
}

// enregistrer : POST pour créer, PUT pour modifier.
const enregistrer = (url, id, corps) => id ? appel(url + '/' + id, 'PUT', corps) : appel(url, 'POST', corps);

// ---------- Formulaires et boutons ----------

// brancher : quand on envoie un formulaire, lance l'action et affiche l'erreur s'il y en a une.
function brancher(idForm, action) {
  const form = el(idForm), erreur = form.querySelector('.erreur'), envoi = form.querySelector('[type=submit]');
  form.onsubmit = async evenement => {
    evenement.preventDefault(); // sans cette ligne, le navigateur recharge la page
    erreur.textContent = '';
    envoi.disabled = true; // pas de double envoi
    try {
      await action(Object.fromEntries(new FormData(form)));
      form.reset();
      form.closest('dialog')?.close();
    } catch (err) {
      erreur.textContent = err.message;
    }
    envoi.disabled = false;
  };
}

brancher('formConnexion', connecter);

brancher('formInscription', async valeurs => {
  await appel('/register', 'POST', { ...valeurs, role: 'joueur' });
  await connecter(valeurs); // le compte est créé : on entre directement
});

brancher('formJoueur', async ({ id, compteId, poste, numero, anneeNaissance, equipeId: equipe }) => {
  const { nom } = comptes.find(c => c.id === Number(compteId)); // le nom vient du compte
  // Un formulaire donne du texte. Le service attend des nombres.
  const corps = { compteId: Number(compteId), nom, poste, numero: Number(numero), anneeNaissance: Number(anneeNaissance), equipeId: Number(equipe) };
  const joueur = await enregistrer(EQUIPE + '/joueurs', id, corps);
  joueurs = ranger(joueurs, joueur);
  dessiner();
  annoncer(joueur.nom + ' : enregistré.');
  // Un joueur qui entre au club doit payer : sa première cotisation se crée toute seule.
  if (id || !sansCotisation().includes(joueur)) return;
  try {
    await creerCotisation(joueur);
    dessiner();
    annoncer(joueur.nom + ' : dans l\'équipe, cotisation du mois à payer.');
  } catch (err) {
    annoncer('Joueur enregistré, mais sa cotisation n\'est pas créée : utilise le bouton de l\'écran Cotisations.');
  }
});

brancher('formEquipe', async ({ id, nom, categorie }) => {
  const equipe = await enregistrer(EQUIPE + '/equipes', id, { nom, categorie });
  equipes = ranger(equipes, equipe);
  equipeId = equipe.id;
  dessiner();
  annoncer(equipe.nom + ' : enregistrée.');
});

brancher('formCotisation', async ({ id, joueurId, mois, montant }) => {
  const corps = { joueurId: Number(joueurId), mois, montant: Number(montant) };
  paiements = ranger(paiements, await enregistrer(PAIEMENT + '/paiements', id, corps));
  dessiner();
  annoncer('Cotisation enregistrée.');
});

brancher('formCompte', async ({ id, nom, email }) => {
  const compte = await appel('/comptes/' + id, 'PUT', { nom, email });
  comptes = ranger(comptes, compte);
  // Le nom est aussi dans equipe-service : on le change aux deux endroits.
  const joueur = joueurDuCompte(compte.id);
  if (joueur) joueurs = ranger(joueurs, await appel(EQUIPE + '/joueurs/' + joueur.id, 'PUT', { ...joueur, nom: compte.nom }));
  dessiner();
  annoncer(compte.nom + ' : enregistré.');
});

brancher('formMotDePasse', async ({ id, motDePasse }) => {
  const compte = await appel('/comptes/' + id + '/mot-de-passe', 'PUT', { motDePasse });
  annoncer(compte.nom + ' : mot de passe changé.');
});

// L'œil : il affiche ou cache le mot de passe. Un champ de type text montre les lettres, un champ password les cache.
for (const oeil of document.querySelectorAll('.oeil')) {
  const champ = oeil.parentElement.querySelector('input');
  const montrer = visible => {
    champ.type = visible ? 'text' : 'password';
    oeil.setAttribute('aria-pressed', visible);
  };
  oeil.onclick = () => montrer(champ.type === 'password');
  champ.form.addEventListener('reset', () => montrer(false)); // le formulaire est vidé : on recache
}

el('deconnexion').onclick = fermerSession;
el('nouveauJoueur').onclick = () => ouvrirJoueur();
el('nouvelleEquipe').onclick = () => ouvrirEquipe();
el('cotisationsDuMois').onclick = creerCellesDuMois;
el('nouvelleCotisation').onclick = () => ouvrirCotisation();
el('modifierEquipe').onclick = () => ouvrirEquipe(equipes.find(e => e.id === equipeId));
el('supprimerEquipe').onclick = () => supprimer(el('titreEquipe').textContent, EQUIPE + '/equipes/' + equipeId,
  () => equipes = equipes.filter(e => e.id !== equipeId));
el('recherche').oninput = el('filtrePoste').onchange = dessiner;
for (const b of document.querySelectorAll('[data-fermer]')) b.onclick = () => b.closest('dialog').close();

// ---------- Démarrage ----------

// À chaque changement d'écran, on redemande les données : un compte créé ailleurs apparaît tout de suite.
async function rafraichir() {
  if (!utilisateur) return;
  try {
    await charger(utilisateur.role);
    if (utilisateur) dessiner(); // toujours connecté
  } catch (err) {
    annoncer(err.message);
  }
}
window.onhashchange = () => { afficher(); rafraichir(); };
// Le joueur revient sur l'onglet : si l'admin a marqué sa cotisation payée, il le voit sans recharger.
document.onvisibilitychange = () => { if (!document.hidden) rafraichir(); };

// DOMContentLoaded : la page, app.js et animation.js sont prêts.
window.addEventListener('DOMContentLoaded', () => {
  const ancien = sessionStorage.getItem('token');
  if (ancien) ouvrirSession(ancien).catch(err => annoncer(err.message));
  else afficher();
});
