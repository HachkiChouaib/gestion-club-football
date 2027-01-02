# Equipe-service (port 3002)

Il gère les équipes et les joueurs du club. Il ne connaît pas les mots de passe : il vérifie seulement la signature du token JWT.

## Commandes

Installer (dans ce dossier, une seule fois) :

```bash
npm install
```

Lancer :

```bash
node server.js
```

## Routes

Toutes les routes exigent le header `Authorization: Bearer <token>`.

| Méthode | URL | Qui | Ce que ça fait |
| --- | --- | --- | --- |
| GET | /equipes | connecté | Toutes les équipes (filtre `?categorie=U17`) |
| GET | /equipes/:id | connecté | Une équipe avec ses joueurs |
| POST | /equipes | admin | Crée une équipe |
| PUT | /equipes/:id | admin | Modifie une équipe |
| DELETE | /equipes/:id | admin | Supprime une équipe, si elle est vide |
| GET | /joueurs | connecté | Tous les joueurs (filtre `?equipeId=1`) |
| GET | /joueurs/:id | connecté | Un joueur |
| POST | /joueurs | admin | Affecte un compte à une équipe (`compteId` obligatoire) |
| PUT | /joueurs/:id | admin | Modifie un joueur |
| DELETE | /joueurs/:id | admin | Supprime un joueur |

## Codes d'erreur

| Code | Quand |
| --- | --- |
| 400 | Champ faux, joueur sans compte, compte déjà dans une équipe, numéro déjà pris ou joueur trop âgé pour la catégorie |
| 401 | Token absent, faux ou expiré |
| 403 | Le rôle n'est pas admin |
| 404 | Équipe ou joueur introuvable |
| 409 | L'équipe à supprimer a encore des joueurs |

## Tester

Se connecter sur auth-service (3001) pour recevoir un token, puis, dans un terminal Git Bash, remplacer `<token>` :

```bash
curl http://localhost:3002/joueurs -H "Authorization: Bearer <token>"
curl -X POST http://localhost:3002/joueurs -H "Authorization: Bearer <token>" -H "Content-Type: application/json" -d '{"compteId":6,"nom":"Amine Skalli","numero":7,"poste":"Milieu","anneeNaissance":2011,"equipeId":3}'
```

La deuxième commande demande un token admin.
