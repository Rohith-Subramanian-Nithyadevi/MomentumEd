# MomentumEd frontend

React and Vite client for MomentumEd. Setup, environment variables and deployment are covered in the [main README](../README.md).

| Command | Purpose |
|---|---|
| `npm run dev` | Start the development server |
| `npm run build` | Build to `dist/` |
| `npm run lint` | Run ESLint |

Pages are in `src/pages`, the signed-in user is held in `src/context/AuthContext.jsx`, and every request goes through `src/services/api.js`.
