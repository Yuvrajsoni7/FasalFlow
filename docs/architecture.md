# Architecture

## Application

FasalFlow is a Next.js App Router application using React and TypeScript. A persistent app shell selects the storefront, marketplace, order, account and operations screens from the current route.

| Area | Location |
| --- | --- |
| Shared domain rules | `lib/domain.ts` |
| Demo fixtures | `lib/seed.ts` |
| Demo persistence and mutations | `lib/store.ts` |
| Workspace API | `app/api/workspace/route.ts` |
| Interface and workflows | `components/` |
| Theme and motion | `app/*.css` |
| Live 3D scene | `components/FarmDiorama.tsx` |
| Welcome particles | `components/InkDrift.tsx` |
| Database foundation | `supabase/schema.sql` |

## Data flow

The interface loads a workspace from the workspace API. Actions return the updated workspace, allowing the UI to refresh cart, order and catalogue views together. The local demo stores workspace state in SQLite and starts from the fixtures in `lib/seed.ts`.

The demo includes quantity validation, bulk pricing, stock updates, repeatable checkout requests and order-state transitions. Tests exercise these behaviors against the local adapter.

## Visual system

The default appearance is light, with an optional dark setting in Account. The welcome scene renders a procedural farm with WebGL, including a moving vehicle and windmill. Pointer movement changes the camera angle. A static illustration is available when WebGL is unavailable. Motion preferences and the welcome pause control reduce animation.

## Integration boundaries

The PostgreSQL schema is a foundation for a future managed adapter. The current application uses SQLite for its demo workflows. Live payment processing, persistent managed storage and institutional identity services require additional integration before a production launch.
