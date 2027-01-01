# Dockerfile — la recette de l'image de paiement-service.

# On part d'une petite image qui contient déjà Node.js 22.
FROM node:22-alpine

# Le dossier de travail dans le conteneur.
WORKDIR /app

# On copie d'abord la liste des paquets, puis on les installe.
# Si seul le code change, Docker ne réinstalle pas les paquets.
COPY package*.json ./
RUN npm install --omit=dev

# On copie le code du service.
COPY . .

# Le port utilisé par le service.
EXPOSE 3003

# La commande qui démarre le service.
CMD ["node", "server.js"]
