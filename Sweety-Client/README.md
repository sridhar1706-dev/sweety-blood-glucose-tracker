# Sweety Client

The Sweety client is a responsive React and TypeScript health dashboard built with Vite and Tailwind CSS. It consumes the existing Sweety REST API without changing the backend contract.

## Technology

- React 19 and TypeScript
- Vite and Tailwind CSS
- React Router and Axios
- TanStack Query
- React Hook Form and Zod
- Recharts, Lucide React, and Sonner
- Vitest and Testing Library

## AI companion UI

Protected, lazy-loaded routes provide persistent Health Chat, a real-data Glucose Analyzer, Nutrition Guide, and Lifestyle Coach. The existing Reports page can request an explanation of its verified backend report without replacing the original statistics. Shared components provide safety notices, simulated-provider badges, loading/error/empty states, and normalized response display.

All AI calls use `src/api/ai.ts` and the normal authenticated Axios client. Charts render only API-returned data. No provider key or prompt is stored in the frontend, and every mock response is visibly labeled **Simulated AI**. See the [complete AI documentation](../Sweety-Server/docs/AI_COMPANION.md).

## Setup

The backend must be available before testing authenticated features.

Windows PowerShell:

```powershell
Copy-Item .env.example .env
npm install
npm run dev
```

macOS or Linux:

```bash
cp .env.example .env
npm install
npm run dev
```

Open `http://localhost:5173`. The example environment points to `http://localhost:3000/api`.

| Variable | Purpose | Default example |
| --- | --- | --- |
| `VITE_API_BASE_URL` | Complete backend API base URL | `http://localhost:3000/api` |

Never put secrets in a Vite environment variable because frontend variables are included in the browser bundle.

## Commands

```bash
npm run dev        # development server
npm run typecheck  # TypeScript validation
npm run lint       # source linting
npm test           # automated tests
npm run build      # production build
npm run preview    # preview production output
```

## Architecture

- `api/` centralizes Axios and endpoint contracts.
- `components/` contains reusable layout, form, chart, reading, and report UI.
- `context/` restores and exposes authentication state.
- `hooks/` owns reusable authentication and reading mutations.
- `pages/` composes complete route views.
- `routes/` protects authenticated and public-only pages.
- `types/` mirrors backend response shapes.
- `validation/` contains Zod schemas shared by forms and tests.

The bearer token and expiry are stored by a dedicated session module. On startup, `/auth/me` verifies the session. Axios attaches the token to authenticated requests and clears it when the API returns `401`. Logout calls the database-backed revocation endpoint before removing the local session.

User actions are validated by Zod, sent through typed API modules, and cached by TanStack Query. Successful mutations invalidate affected reading and report queries so visible data refreshes from the backend. The frontend never fabricates statistics or report points.

Glucose range labels are configurable presentation guides for personal tracking. They are not diagnoses or medical advice.
