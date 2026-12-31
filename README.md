# FasalFlow

**Farm-to-institution produce procurement workspace**

Live deployment · [fasal-flow.vercel.app](https://fasal-flow.vercel.app/)

FasalFlow brings bulk produce discovery, purchasing, quality records and delivery tracking into one responsive workspace. The current release includes a light-first interface, optional dark appearance and an interactive 3D farm introduction.

## Product experience

- **Marketplace** — Search and filter produce by category, availability, price, supplier and grade. Review bulk pricing and minimum quantities.
- **Procurement** — Manage a cart, choose a delivery window and place a demo cash-on-delivery order.
- **Orders** — Review order history, recorded delivery updates, invoices and reorders.
- **Institutions** — Switch between demo workspaces and manage profile preferences and saved lists.
- **Operations** — Manage catalogue items, inventory, suppliers, inspections and order progression in the demo dashboard.
- **Visual experience** — Explore a live WebGL farm diorama with camera response, moving equipment, animated navigation and reduced-motion support.

## Quick start

Requirements are Node.js 22.13 or newer and npm.

```sh
npm ci
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). The welcome experience can be replayed from **About**. Appearance controls are under **Account → Appearance**.

The local demo creates `.data/demo.sqlite` automatically. Copy `.env.example` to `.env.local` if you need to customize the demo settings. The default demo operations password is `harvest-demo`.

## Development

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the local development server |
| `npm run build` | Create a production build |
| `npm run start` | Serve the production build |
| `npm run typecheck` | Check TypeScript |
| `npm run lint` | Run ESLint |
| `npm test` | Run automated tests |

Run the checks before pushing changes.

## Deployment

The application uses the Next.js App Router and can be built on Vercel. Connect the repository to a Vercel project, select the Next.js framework preset and use `npm run build` as the build command. Pushes to the configured production branch trigger deployments when automatic deployment is enabled.

**Demo storage is temporary on Vercel.** The demo uses the function's temporary directory there. Instances can restart or run independently, so workspace state may reset or be unavailable across requests. A durable public pilot requires the managed database integration described in the [deployment guide](docs/deployment.md).

## Project structure

```text
app/                 App Router layout, styles and workspace API
components/          Welcome scene, storefront, workflows and operations UI
lib/                 Domain rules, demo persistence and integrations
public/              Brand assets, illustrations and reference photography
scripts/             Asset generation utilities
supabase/            PostgreSQL schema foundation
tests/               Domain and workspace tests
docs/                Architecture and deployment notes
```

See [architecture](docs/architecture.md) for implementation boundaries and [deployment](docs/deployment.md) for release steps.

## Demo scope

Prices, inventory, suppliers and orders are illustrative. Reference photographs do not depict verified stock. Checkout records demo COD orders and does not collect real payments. Legal pages are drafts. A production database adapter, institutional identity integration and live payment integration remain separate work.

## Asset credits

The FasalFlow mark, illustrations and WebGL scene are project artwork. Catalogue reference photographs are from Pexels under the [Pexels license](https://www.pexels.com/license/). Individual source links are listed in [photo credits](public/produce/credits.json).
