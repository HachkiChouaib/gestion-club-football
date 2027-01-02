# Paiement-service (port 3003)

Il gère les cotisations que les joueurs payent au club. Un joueur voit seulement les siennes, l'admin voit tout.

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
| GET | /paiements/mes-paiements | connecté | Mes cotisations seulement |
| GET | /paiements | admin | Toutes les cotisations (filtre `?joueurId=2`) |
| POST | /paiements | admin | Crée une cotisation, statut « à payer » |
| PUT | /paiements/:id | admin | Corrige une cotisation à payer |
| DELETE | /paiements/:id | admin | Supprime une cotisation à payer |
| PUT | /paiements/:id/declarer | joueur concerné | Déclare avoir payé, statut « déclaré » |
| PUT | /paiements/:id/payer | admin | Marque la cotisation « payé » |

`joueurId` est l'id du **compte** dans auth-service, celui qui est écrit dans le token. Ce n'est pas l'id du joueur dans equipe-service.

## Codes d'erreur

| Code | Quand |
| --- | --- |
| 400 | joueurId, mois ou montant faux |
| 401 | Token absent, faux ou expiré |
| 403 | Le rôle n'est pas admin |
| 404 | Paiement introuvable |
| 409 | Cotisation déjà créée pour ce mois, déjà déclarée ou déjà payée |

## Tester

Se connecter sur auth-service (3001) pour recevoir un token, puis, dans un terminal Git Bash, remplacer `<token>` :

```bash
curl http://localhost:3003/paiements/mes-paiements -H "Authorization: Bearer <token>"
curl -X POST http://localhost:3003/paiements -H "Authorization: Bearer <token>" -H "Content-Type: application/json" -d '{"joueurId":2,"mois":"2027-02","montant":1000}'
```

La deuxième commande demande un token admin.
