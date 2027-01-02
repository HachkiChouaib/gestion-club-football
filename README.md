<p align="center"><img src="code/auth-service/public/logo.svg" alt="Logo de l'Académie FC Lions" width="130"></p>

<h1 align="center">Académie FC Lions</h1>

<p align="center">Gestion d'un club de football avec 3 microservices Express, qui communiquent par token JWT.</p>

<p align="center"><b><a href="https://academie-fc-lions.vercel.app">Voir le site en ligne</a></b></p>

## Le projet

| Service | Port | Rôle |
| --- | --- | --- |
| auth-service | 3001 | Comptes, connexion, création du token JWT. Il envoie aussi le site |
| equipe-service | 3002 | Équipes et joueurs (U15, U17, U20 et Seniors) |
| paiement-service | 3003 | Cotisations que les joueurs payent au club |

**Outils :** Node.js, Express, bcrypt, JWT, Docker, Kubernetes, Vercel. Le site est en HTML, CSS et JavaScript, avec Three.js pour la 3D.

## Démarrer

Avec Docker Desktop ouvert, à la racine du projet :

```bash
docker compose up --build -d
```

Puis ouvrir http://localhost:3001 et se connecter :

| Rôle | Email | Mot de passe |
| --- | --- | --- |
| Admin | admin@academie.ma | admin123 |
| Joueur | karim@academie.ma | joueur123 |

Tout arrêter : `docker compose down`

## Comment ça marche

1. Le joueur crée son compte.
2. L'admin l'affecte à une équipe. Sa cotisation du mois se crée toute seule : 800 MAD pour un Junior, 1 000 MAD pour un Senior.
3. Le joueur paye au club, puis clique sur « J'ai payé ».
4. L'admin voit un compteur dans le menu. Il confirme s'il a reçu l'argent, sinon la cotisation redevient « à payer ».
5. Le joueur voit « Payé » et peut ouvrir son reçu.

### Le token JWT

1. Le client envoie son email et son mot de passe à **auth-service**.
2. auth-service compare le mot de passe avec bcrypt, puis signe un token qui contient l'id et le rôle.
3. Le client envoie ce token à **equipe-service** ou **paiement-service**.
4. Le service vérifie la signature avec la même clé `JWT_SECRET`, puis le rôle. Il n'appelle pas auth-service.

Sans token valide, la réponse est **401**. Avec un token valide mais sans le bon rôle, c'est **403**.

## Structure des dossiers

```
code/
  auth-service/        comptes et connexion
    public/            le site du club
  equipe-service/      équipes et joueurs
  paiement-service/    cotisations
k8s/                   fichiers Kubernetes
docker-compose.yml     lance les 3 services avec Docker
tester.js              teste les 3 services
academie.postman_collection.json
vercel.json            version en ligne
```

Chaque service a la même organisation :

| Fichier | Rôle |
| --- | --- |
| `server.js` | Démarre le service |
| `routes/` | Ce que fait le service pour chaque adresse |
| `data/` | Les données, en mémoire |
| `verifierToken.js` | Vérifie le token et le rôle |
| `partagerDonnees.js` | En ligne seulement : les copies du service partagent les mêmes données |
| `Dockerfile` | La recette de l'image Docker |

## Autres façons de lancer

Les ports sont les mêmes partout : arrêter une version avant d'en lancer une autre.

### Avec Node.js (18 ou plus)

Installer les paquets, une seule fois :

```bash
npm install --prefix code/auth-service
npm install --prefix code/equipe-service
npm install --prefix code/paiement-service
```

Puis lancer chaque service dans son propre terminal :

```bash
node code/auth-service/server.js
node code/equipe-service/server.js
node code/paiement-service/server.js
```

### Avec Kubernetes

Activer Kubernetes dans Docker Desktop, puis :

```bash
docker compose build
kubectl apply -f k8s/
kubectl get pods
```

Simuler une panne : on supprime un pod, et Kubernetes en recrée un tout seul.

```bash
kubectl delete pod -l app=paiement-service
kubectl get pods
```

Tout arrêter : `kubectl delete -f k8s/`

## Tester

Avec les 3 services démarrés :

```bash
node tester.js
```

Le script fait 84 vérifications, erreurs comprises. Redémarrer ensuite les services pour retrouver les données de départ.

Pour tester à la main, importer `academie.postman_collection.json` dans Postman. Les requêtes de connexion rangent les tokens toutes seules.

## Les routes

Toutes les routes, sauf `/register` et `/login`, demandent le header `Authorization: Bearer <token>`.

### auth-service

| Méthode | Adresse | Qui | Action |
| --- | --- | --- | --- |
| POST | /register | tous | Créer un compte `{ nom, email, motDePasse, role }` |
| POST | /login | tous | Se connecter `{ email, motDePasse }`, renvoie un token valable 1 heure |
| GET | /comptes | admin | Voir les comptes, sans les mots de passe |
| PUT | /comptes/:id | admin | Corriger un compte `{ nom, email }` |
| PUT | /comptes/:id/mot-de-passe | admin | Donner un nouveau mot de passe `{ motDePasse }` |
| DELETE | /comptes/:id | admin | Supprimer le compte d'un joueur |

### equipe-service

| Méthode | Adresse | Qui | Action |
| --- | --- | --- | --- |
| GET | /equipes, /equipes/:id | connecté | Voir les équipes (filtre `?categorie=U17`) |
| POST | /equipes | admin | Ajouter une équipe `{ nom, categorie }` |
| PUT, DELETE | /equipes/:id | admin | Modifier, ou supprimer si elle est vide |
| GET | /joueurs, /joueurs/:id | connecté | Voir les joueurs (filtre `?equipeId=1`) |
| POST | /joueurs | admin | Affecter un compte `{ compteId, nom, numero, poste, anneeNaissance, equipeId }` |
| PUT, DELETE | /joueurs/:id | admin | Modifier ou supprimer un joueur |

Un joueur plus jeune peut jouer dans une catégorie plus haute. Un joueur trop âgé est refusé.

### paiement-service

| Méthode | Adresse | Qui | Action |
| --- | --- | --- | --- |
| GET | /paiements/mes-paiements | connecté | Voir ses propres cotisations |
| PUT | /paiements/:id/declarer | joueur concerné | Dire « J'ai payé » |
| GET | /paiements | admin | Voir toutes les cotisations (filtre `?joueurId=2`) |
| POST | /paiements | admin | Créer une cotisation `{ joueurId, mois, montant }` |
| PUT | /paiements/:id/payer | admin | Confirmer le paiement |
| PUT, DELETE | /paiements/:id | admin | Corriger ou supprimer, si elle n'est pas payée |

## Limites connues

- **Pas de base de données :** les données sont en mémoire et repartent au départ à chaque redémarrage.
- **En ligne :** si deux personnes changent les mêmes données en moins de 2 secondes, un changement peut se perdre.
- **Comptes admin :** `/register` accepte `role: "admin"`, comme demandé dans l'énoncé. Dans un vrai projet, seul un admin pourrait en créer un autre.
- **Services séparés :** equipe-service et paiement-service ne vérifient pas que le compte existe. C'est le site qui propose seulement les comptes inscrits.
- **Clé JWT :** la clé dans le code sert au développement. En production, il faut définir `JWT_SECRET` dans les 3 services.
