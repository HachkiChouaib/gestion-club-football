# Académie FC Lions

Projet cloud native : gestion d'un club de football avec 3 microservices Express qui communiquent par token JWT.

| Service | Port | Rôle |
| --- | --- | --- |
| auth-service | 3001 | Comptes, connexion, création du token JWT |
| equipe-service | 3002 | Équipes et joueurs (Juniors U15, U17, U20 et Seniors) |
| paiement-service | 3003 | Cotisations que les joueurs payent au club |

## Structure des dossiers

```
code/
  auth-service/        comptes et connexion (3001)
    public/            le site du club (HTML, CSS, JavaScript)
  equipe-service/      équipes et joueurs (3002)
  paiement-service/    cotisations (3003)
docker-compose.yml     lance les 3 services avec Docker
k8s/                   lance les 3 services avec Kubernetes
tester.js              teste les 3 services
vercel.json            configuration de la version en ligne
academie.postman_collection.json
```

Chaque service a la même organisation :

- `server.js` : le point d'entrée, il démarre le service.
- `routes/` : ce que fait le service pour chaque adresse.
- `data/` : les données, en mémoire.
- `verifierToken.js` : vérifie le token et le rôle.
- `partagerDonnees.js` : pour la version en ligne seulement (voir plus bas).
- `Dockerfile` : la recette de son image Docker.

Le site du club est dans `code/auth-service/public/`. Il appelle les 3 services avec le token :

- `index.html` et `style.css` : les écrans et leur apparence.
- `app.js` : la connexion, les appels aux 3 services et les tableaux.
- `animation.js` : choisit la scène 3D à montrer (stade, maillot, fiche d'un joueur).
- `stade3d.js` : les décors 3D de la maquette, avec la bibliothèque Three.js.

## Lancer le projet

Il faut Node.js 18 ou plus. Une seule fois, avec internet :

```bash
cd code/auth-service && npm install
cd ../equipe-service && npm install
cd ../paiement-service && npm install
```

Ensuite, ouvrir **3 terminaux** à la racine du projet, un par service :

```bash
node code/auth-service/server.js
```

```bash
node code/equipe-service/server.js
```

```bash
node code/paiement-service/server.js
```

Puis ouvrir http://localhost:3001 dans le navigateur. Sur l'écran de connexion, deux boutons permettent d'entrer comme admin ou comme joueur.

## Lancer avec Docker

Il faut Docker Desktop, ouvert. Pas besoin d'installer les paquets : chaque conteneur contient déjà tout. Une seule commande, à la racine du projet :

```bash
docker compose up --build -d
```

Voir les conteneurs, puis tout arrêter :

```bash
docker compose ps
docker compose down
```

Le site est sur http://localhost:3001. Les ports sont les mêmes : il faut arrêter les services lancés avec `node` avant.

## Lancer avec Kubernetes

Il faut activer Kubernetes dans Docker Desktop (Settings, Kubernetes). Arrêter Docker Compose avant, car les ports sont les mêmes.

Construire les images, puis tout lancer :

```bash
docker compose build
kubectl apply -f k8s/
kubectl get pods
```

Les adresses ne changent pas : http://localhost:3001, 3002 et 3003.

Simuler une panne : on supprime un pod, Kubernetes en recrée un tout seul.

```bash
kubectl delete pod -l app=paiement-service
kubectl get pods
```

Tout arrêter :

```bash
kubectl delete -f k8s/
```

## Version en ligne

Le projet est hébergé dans le cloud avec Vercel : https://academie-fc-lions.vercel.app

Le site et les 3 services sont derrière la même adresse.

Vercel lance plusieurs copies de chaque service, et chaque copie a sa propre mémoire. `partagerDonnees.js` leur fait partager les mêmes données, avec le cache de Vercel. Ce n'est pas une base de données : chaque nouvelle mise en ligne repart des données de départ.

## La logique du club

1. La personne crée son compte (auth-service).
2. L'admin affecte ce compte à une équipe (equipe-service). Le joueur garde l'id du compte dans `compteId` : pas de joueur sans compte, et un compte = un seul joueur.
3. Quand le joueur entre dans une équipe, le site crée sa cotisation du mois (paiement-service) : 800 MAD pour un Junior, 1 000 MAD pour un Senior. Les mois suivants, l'admin crée celles de tous les joueurs en un clic.
4. Le joueur paye au club, et l'admin marque la cotisation payée. Elle ne change plus.
5. L'admin et le joueur voient le même état : « À payer » ou « Payé ».

Sur le site, l'admin ne peut pas supprimer un compte qui est encore dans une équipe ou qui a une cotisation à payer.

## Comptes de démonstration

| Email | Mot de passe | Rôle |
| --- | --- | --- |
| admin@academie.ma | admin123 | admin |
| karim@academie.ma | joueur123 | joueur |
| anas@academie.ma, nabil@academie.ma, zakaria@academie.ma | joueur123 | joueur |

## Routes

Toutes les routes, sauf `/register` et `/login`, exigent le header `Authorization: Bearer <token>`.

### auth-service (3001)

| Méthode | URL | Corps | Réponse |
| --- | --- | --- | --- |
| POST | /register | `{ nom, email, motDePasse, role }` | 201, le compte sans mot de passe |
| POST | /login | `{ email, motDePasse }` | 200, `{ token }` valable 1 heure |
| GET | /comptes | aucun, token admin | 200, tous les comptes sans les mots de passe |
| PUT | /comptes/:id | `{ nom, email }`, token admin | 200, le compte corrigé |
| DELETE | /comptes/:id | aucun, token admin | 204, le compte du joueur est supprimé |
| PUT | /comptes/:id/mot-de-passe | `{ motDePasse }`, token admin | 200, nouveau mot de passe pour un joueur qui a oublié le sien |

### equipe-service (3002)

| Méthode | URL | Qui | Ce que ça fait |
| --- | --- | --- | --- |
| GET | /joueurs | connecté | Liste (filtre `?equipeId=1`) |
| GET | /joueurs/:id | connecté | Un joueur |
| POST | /joueurs | admin | Affecte un compte à une équipe `{ compteId, nom, numero, poste, anneeNaissance, equipeId }` |
| PUT | /joueurs/:id | admin | Modifie |
| DELETE | /joueurs/:id | admin | Supprime |
| GET | /equipes | connecté | Liste (filtre `?categorie=U17`) |
| GET | /equipes/:id | connecté | Une équipe avec ses joueurs |
| POST | /equipes | admin | Ajoute `{ nom, categorie }` |
| PUT | /equipes/:id | admin | Modifie |
| DELETE | /equipes/:id | admin | Supprime, si l'équipe est vide |

Règle des catégories : un joueur plus jeune peut jouer plus haut, un joueur trop âgé est refusé.

### paiement-service (3003)

| Méthode | URL | Qui | Ce que ça fait |
| --- | --- | --- | --- |
| GET | /paiements/mes-paiements | connecté | Mes cotisations seulement |
| GET | /paiements | admin | Toutes les cotisations |
| POST | /paiements | admin | Crée `{ joueurId, mois, montant }`, statut « à payer » |
| PUT | /paiements/:id | admin | Corrige une cotisation à payer |
| DELETE | /paiements/:id | admin | Supprime une cotisation à payer |
| PUT | /paiements/:id/payer | admin | Marque la cotisation « payé » |

## Tester

Avec les 3 services démarrés :

```bash
node tester.js
```

Le script vérifie les 3 services et les codes 200, 201, 204, 400, 401, 403, 404 et 409. Redémarrer les services ensuite pour retrouver les données de départ.

Pour tester à la main, importer `academie.postman_collection.json` dans Postman. Les deux requêtes de connexion rangent les tokens toutes seules.

## Comment les services communiquent

1. Le client envoie son email et son mot de passe à **auth-service**.
2. auth-service compare le mot de passe avec bcrypt, puis signe un token JWT qui contient l'id et le rôle.
3. Le client envoie ce token à **equipe-service** ou **paiement-service**.
4. Le service vérifie la signature avec la même clé `JWT_SECRET`, puis le rôle. Il n'appelle pas auth-service.

| Code | Sens |
| --- | --- |
| 401 | Je ne sais pas qui tu es (token absent, faux ou expiré) |
| 403 | Je sais qui tu es, mais tu n'as pas le droit |

## Limites connues

- Les services ne s'appellent pas entre eux : equipe-service et paiement-service ne vérifient pas que le compte existe. C'est le site qui propose seulement les comptes inscrits.
- Les données sont en mémoire : elles repartent à zéro au redémarrage. Un nouveau compte s'ajoute au tableau `db.comptes`, pas dans le fichier `data/comptes.js`.
- En ligne, si deux personnes changent les mêmes données dans les 2 mêmes secondes, un changement peut se perdre. La solution serait une vraie base de données.
- `/register` accepte `role: "admin"`, comme demandé dans l'énoncé. Dans un vrai projet, seul un admin pourrait créer un autre admin.
- La clé JWT a une valeur de développement. En production, définir `JWT_SECRET` dans les 3 services.
