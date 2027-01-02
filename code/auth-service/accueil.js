// accueil.js — la page d'accueil, affichée par GET /.
// En ligne, l'adresse principale du projet mène à auth-service : la page présente donc les 3 services.

module.exports = `<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Académie FC Lions</title>
  <style>
    body { margin: 0; font: 17px/1.55 system-ui, sans-serif; color: #1b2420; }
    header { background: #1d5c43; color: #fff; padding: 48px 0; }
    header > *, main { max-width: 760px; margin: 0 auto; padding: 0 24px; }
    h1 { font-size: 40px; line-height: 1.15; }
    main { padding-top: 24px; padding-bottom: 48px; }
    h2 { font-size: 22px; margin: 32px 0 8px; color: #1d5c43; }
    table { width: 100%; border-collapse: collapse; }
    th, td { text-align: left; padding: 8px 12px 8px 0; border-bottom: 1px solid #cfdad4; vertical-align: top; }
    code { font-family: Consolas, monospace; overflow-wrap: anywhere; }
    a { color: #1d5c43; }
  </style>
</head>
<body>
  <header>
    <h1>Académie FC Lions</h1>
    <p>Gestion d'un club de football avec 3 microservices Express et des tokens JWT.</p>
  </header>
  <main>
    <h2>auth-service : comptes et connexion</h2>
    <table>
      <tr><th>Route</th><th>Qui</th><th>Action</th></tr>
      <tr><td><code>POST /register</code></td><td>Tout le monde</td><td>Créer un compte</td></tr>
      <tr><td><code>POST /login</code></td><td>Tout le monde</td><td>Recevoir un token</td></tr>
    </table>
    <h2>equipe-service : équipes et joueurs</h2>
    <table>
      <tr><th>Route</th><th>Qui</th><th>Action</th></tr>
      <tr><td><code>GET /equipes</code>, <code>GET /joueurs</code></td><td>Connecté</td><td>Lire</td></tr>
      <tr><td><code>POST</code>, <code>PUT</code>, <code>DELETE</code></td><td>Admin</td><td>Ajouter, modifier, supprimer</td></tr>
    </table>
    <h2>paiement-service : cotisations</h2>
    <table>
      <tr><th>Route</th><th>Qui</th><th>Action</th></tr>
      <tr><td><code>GET /paiements/mes-paiements</code></td><td>Connecté</td><td>Voir ses cotisations</td></tr>
      <tr><td><code>GET /paiements</code>, <code>POST /paiements</code></td><td>Admin</td><td>Tout voir, créer</td></tr>
      <tr><td><code>PUT /paiements/:id/payer</code></td><td>Admin</td><td>Marquer payé</td></tr>
    </table>
    <h2>Comment tester</h2>
    <p>Les routes protégées demandent un token : sans lui, la réponse est 401. Le mode d'emploi est dans le <a href="https://github.com/HachkiChouaib/gestion-club-football">dépôt GitHub</a>.</p>
  </main>
</body>
</html>`;
