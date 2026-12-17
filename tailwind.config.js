/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        // RADAR FEVER Brief Developpeurs v1.0 — Palette Officielle
        noir: '#0A0A0A',            // Fond par defaut & texte sur bouton Fievre
        blanc: '#FFFFFF',           // Texte principal & logo (19,8:1 sur Noir)
        fievre: {
          DEFAULT: '#FF2E4D',       // Un seul accent : actions, actif, erreurs (Texte Noir dessus)
          hover: '#E6223F',
        },
        surface: {
          DEFAULT: '#1A1A1A',       // Cartes, feuilles
          high: '#2B2B2B',          // Bordures, champs, etats eleves
        },
        rfGray: {
          light: '#A3A3A3',         // Texte secondaire sombre (7,9:1 sur Noir)
          DEFAULT: '#6B6B6B',       // Texte secondaire clair (5,3:1 sur Blanc)
        },
        rfSuccess: '#22C55E',       // Billet valide, titre joue
        rfWarning: '#FFB020',       // Presque complet
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        heading: ['Jost', 'system-ui', 'sans-serif'],
        display: ['Jost', 'system-ui', 'sans-serif'],
        mono: ['ui-monospace', 'SFMono-Regular', 'Menlo', 'Monaco', 'Consolas', 'monospace'],
      },
      borderRadius: {
        'sm': '8px',
        'md': '12px',
        'lg': '16px',
        'xl': '24px',
        'pill': '999px',
      },
      boxShadow: {
        'level0': 'none',
        'level1': '0 1px 3px rgba(0, 0, 0, 0.45)',
        'level2': '0 8px 24px rgba(0, 0, 0, 0.65)',
      }
    },
  },
  plugins: [],
}
