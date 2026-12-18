# RADAR FEVER — Frontend

Application web de billetterie et de découverte des événements, développée avec React, TypeScript et Vite.

## Démarrage local

```sh
npm ci
npm run dev
```

## Déploiement Netlify

Le fichier `netlify.toml` définit la commande `npm run build` et le dossier publié `dist`.

## Mode présentation

Le déploiement Netlify active `VITE_PRESENTATION_MODE=true`. Le bouton « Profil démo » permet de créer ou reprendre un profil temporaire et de choisir un espace Festivalier, Organisateur, DJ ou Standier. Les exemples et modifications restent dans la session de l’onglet. Les paiements sont simulés et les profils ne sont pas partagés entre visiteurs.

Pour lancer ce mode localement, définir `VITE_PRESENTATION_MODE=true` dans `.env.local` avant `npm run dev`.

Pour une version reliée au backend, désactiver le mode présentation dans `netlify.toml`, renseigner `VITE_API_BASE_URL` avec l’URL publique de l’API se terminant par `/api/v1`, puis relancer le déploiement.
