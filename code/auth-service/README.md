# Auth-service (port 3001)

Il gère les comptes, la connexion et la création du token JWT. Le mot de passe est haché avec bcrypt, jamais stocké en clair.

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

| Méthode | URL | Ce que ça fait |
| --- | --- | --- |
| GET | / | Affiche le site du club (dossier `public/`) |
| POST | /register | Crée un compte (rôle `admin` ou `joueur`) |
| POST | /login | Se connecte, renvoie un token JWT valable 1 heure |
| GET | /comptes | Liste des comptes, sans les mots de passe. Admin seulement, avec le header `Authorization: Bearer <token>` |
| PUT | /comptes/:id | Corrige le nom ou l'email d'un joueur. Admin seulement |
| DELETE | /comptes/:id | Supprime le compte d'un joueur. Admin seulement |
| PUT | /comptes/:id/mot-de-passe | Mot de passe oublié : l'admin en donne un nouveau au joueur. Admin seulement |

## Codes d'erreur

| Code | Quand |
| --- | --- |
| 400 | Champ manquant, email invalide, rôle inconnu ou nouveau mot de passe trop court |
| 401 | Email ou mot de passe incorrect, ou token absent, faux ou expiré |
| 403 | Le rôle n'est pas admin, ou le compte à changer est celui d'un admin |
| 404 | Compte introuvable |
| 409 | Email déjà utilisé |

## Tester

Dans un terminal Git Bash :

```bash
curl -X POST http://localhost:3001/register -H "Content-Type: application/json" -d '{"nom":"Test","email":"test@academie.ma","motDePasse":"secret123","role":"joueur"}'
curl -X POST http://localhost:3001/login -H "Content-Type: application/json" -d '{"email":"test@academie.ma","motDePasse":"secret123"}'
```

La connexion renvoie un token. On l'envoie ensuite aux deux autres services dans le header : `Authorization: Bearer <token>`.
