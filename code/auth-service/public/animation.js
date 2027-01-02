// animation.js — la 3D du site : le stade de l'accueil, la page du maillot et la fiche d'un joueur.
// Les décors sont dans stade3d.js : c'est la 3D de la maquette, faite avec la bibliothèque Three.js.
// Stade.monter crée le stade, Stade.vitrine crée les maillots. Ici, on choisit quelle scène montrer et quand.

// calme : dans les réglages de son ordinateur, l'utilisateur a demandé moins d'animations.
const calme = matchMedia('(prefers-reduced-motion: reduce)');
calme.onchange = () => scene?.calme(calme.matches);

// ---------- Ouvrir et fermer une scène ----------

let scene = null; // la scène à l'écran : une seule à la fois
let demande = 0;  // le numéro de la dernière scène demandée

// stade3d.js est un gros fichier (1,5 Mo) : on le charge une seule fois, quand on en a besoin.
let chargement;
function charger3D() {
  chargement ??= new Promise((pret, rate) => {
    const script = document.createElement('script');
    script.onload = pret;
    script.onerror = rate;
    script.src = 'stade3d.js';
    document.head.append(script);
  });
  return chargement;
}

function fermerScene() {
  demande++;
  scene?.detruire();
  scene = null;
}

// fabrique : 'monter' ou 'vitrine'. bloc : l'élément qui contient la toile (canvas).
// defileur : ce qu'on fait défiler. Sa position fait avancer la caméra.
// Renvoie false si l'utilisateur a changé d'écran pendant la préparation.
async function ouvrirScene(fabrique, bloc, defileur) {
  fermerScene();
  const numero = demande;
  // Une toile déjà utilisée garde des traces de l'ancienne scène : on en met une neuve.
  const canvas = bloc.querySelector('canvas').cloneNode();
  bloc.querySelector('canvas').replaceWith(canvas);
  bloc.classList.add('attente'); // le logo du club s'affiche pendant la préparation
  try {
    await charger3D();
    if (numero !== demande) return false;
    const nouvelle = await Stade[fabrique]({ canvas, defileur, calme: calme.matches });
    if (numero === demande) scene = nouvelle;
    else nouvelle.detruire();
    return numero === demande;
  } finally {
    if (numero === demande) bloc.classList.remove('attente');
  }
}

// montrer3D : app.js l'appelle à chaque changement d'écran. Seuls l'accueil et la page du maillot sont en 3D.
async function montrer3D(page) {
  fermerScene();
  const fabrique = { '': 'monter', maillot: 'vitrine' }[page];
  if (!fabrique) return;
  const bloc = el(page ? 'ecran-maillot' : 'ecran-accueil');
  // Internet est lent ? Si le fichier de la 3D n'est pas là après 6 secondes, on montre les textes sans le film.
  const secours = setTimeout(() => bloc.classList.remove('film'), 6000);
  const arreter = () => clearTimeout(secours);
  charger3D().then(arreter, arreter);
  try {
    if (!await ouvrirScene(fabrique, bloc, document.documentElement)) return;
    const { nom, numero, tenue } = bloc.querySelector('.flocage').elements;
    scene.tenue(tenue.value);
    scene.perso(nom.value, numero.value);
    if (bloc.classList.contains('film')) jouerFilm();
  } catch (err) {
    // Pas de 3D sur cet appareil : style.css montre une photo du stade à la place.
    console.warn('3D indisponible', err);
    bloc.classList.add('sans3d');
    bloc.classList.remove('film');
  }
}

// ---------- Le film d'ouverture ----------

// La caméra tourne autour du maillot dans le noir, puis le stade s'allume. Les textes arrivent à la fin.
const accueil = el('ecran-accueil');

function jouerFilm() {
  scrollTo(0, 0);
  accueil.classList.add('film');
  scene.film(() => accueil.classList.remove('film'));
}

function passerFilm() {
  if (accueil.hidden || !accueil.classList.contains('film')) return;
  scene?.passer();
  accueil.classList.remove('film');
}

// Le film s'arrête avec le bouton, avec la touche Échap, ou dès qu'on fait défiler la page.
el('voirFilm').onclick = () => { if (scene) jouerFilm(); };
el('passerFilm').onclick = passerFilm;
window.onkeydown = evenement => { if (evenement.key === 'Escape') passerFilm(); };
window.onscroll = () => { if (scrollY > 40) passerFilm(); };

// ---------- Ton nom sur le maillot ----------

let pauseFrappe;
for (const form of document.querySelectorAll('.flocage')) {
  form.onsubmit = evenement => evenement.preventDefault();
  form.oninput = evenement => {
    const { nom, numero, tenue } = form.elements;
    if (evenement.target.name === 'tenue') return scene?.tenue(tenue.value);
    numero.value = numero.value.replace(/\D/g, ''); // seulement des chiffres
    // Le maillot est redessiné quand on arrête d'écrire, pas à chaque lettre.
    clearTimeout(pauseFrappe);
    pauseFrappe = setTimeout(() => scene?.perso(nom.value, numero.value), 180);
  };
}

// ---------- La fiche d'un joueur ----------

// liste : les joueurs de l'équipe affichée. rang : la place du joueur dans cette liste.
async function ouvrirFiche(liste, rang) {
  const joueur = liste[rang], equipe = equipes.find(e => e.id === joueur.equipeId);
  const precedent = el('fichePrecedent'), suivant = el('ficheSuivant'), etat = el('ficheEtat');
  el('ficheNumero').textContent = joueur.numero;
  el('ficheNom').textContent = joueur.nom;
  el('ficheTexte').textContent = joueur.poste + ', ' + equipe.nom + ', catégorie ' + equipe.categorie + '.';
  // Après le dernier joueur, on revient au premier.
  precedent.onclick = () => ouvrirFiche(liste, (rang - 1 + liste.length) % liste.length);
  suivant.onclick = () => ouvrirFiche(liste, (rang + 1) % liste.length);
  if (!el('fiche').open) el('fiche').showModal();
  try {
    if (!scene) { // le premier joueur : on construit le stade. Ensuite, on change seulement le maillot.
      etat.textContent = 'Le maillot arrive…';
      precedent.disabled = suivant.disabled = true;
      // Rien ne défile dans la fiche. aller(1) place la caméra derrière le maillot.
      if (!await ouvrirScene('monter', el('fiche'), { scrollTop: 0, scrollHeight: 0, clientHeight: 0 })) return;
      scene.aller(1);
    }
    scene.tenue(joueur.poste === 'Gardien' ? 'vert' : 'rouge');
    scene.perso(nomDeFamille(joueur), joueur.numero);
    etat.textContent = '';
  } catch (err) {
    console.warn('3D indisponible', err);
    etat.textContent = 'La 3D n\'est pas disponible sur cet appareil.';
  }
  precedent.disabled = suivant.disabled = false;
}
