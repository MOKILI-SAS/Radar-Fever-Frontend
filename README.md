# RADAR FEVER — Frontend

Application web de billetterie et de découverte des événements, développée avec React, TypeScript et Vite.

## Démarrage local

```sh
npm ci
npm run dev
```

## Déploiement Netlify

Le fichier `netlify.toml` définit la commande `npm run build` et le dossier publié `dist`.

Pour utiliser une API Radar déployée, renseigner `VITE_API_BASE_URL` avec son URL publique se terminant par `/api/v1` dans les variables du site Netlify, puis relancer le déploiement. Sans API configurée, la page publique affiche les données de démonstration intégrées.
