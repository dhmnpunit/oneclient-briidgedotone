# OneClient (Briidge)

OneClient is a workspace for freelancers, agencies, and their clients. It brings projects, tasks, documents, messages, and invoices into one place so project updates don’t have to live across email threads and shared folders.

## What you can do

- **Set up a workspace.** Create an agency, invite teammates or clients, and assign people to projects.
- **Run a project.** Track tasks and subtasks, comment on work, share documents, and message the people involved.
- **Handle billing.** Create client invoices and manage workspace subscriptions through the Dodo Payments integration.

## How it’s built

| Part | Where to look |
| --- | --- |
| Next.js and TypeScript app, including role-specific pages | `src/app/` |
| Convex data model and backend functions | [`convex/schema.ts`](convex/schema.ts), `convex/` |
| Clerk authentication and client/team invitations | [Auth notes](docs/auth-and-invitation), `src/app/api/invitations/` |
| Dodo Payments checkout and webhooks | `src/app/api/checkout/dodo/`, `src/app/api/webhooks/dodo/` |

**A good place to start:** [`convex/schema.ts`](convex/schema.ts) shows how agencies, memberships, clients, projects, and tasks fit together. Then follow the [client invitation code](src/app/api/invitations/client) to see how a client joins the workspace.

## Run locally

You’ll need Node.js, npm, and your own development projects in [Clerk](https://clerk.com/) and [Convex](https://www.convex.dev/).

1. Install dependencies with `npm ci`.
2. Create an untracked `.env.local` with `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` and `CLERK_SECRET_KEY` from your Clerk development instance.
3. Run `npx convex dev` to connect a Convex development deployment and set `NEXT_PUBLIC_CONVEX_URL`. Configure `CLERK_JWT_ISSUER_DOMAIN` in that Convex deployment; see [`convex/auth.config.ts`](convex/auth.config.ts) and the [Clerk setup notes](docs/auth-and-invitation/clerk-setup-guide.md).
4. In a second terminal, run `npm run dev` and open [localhost:3000](http://localhost:3000).

For the full sign-up flow, configure the [Clerk webhook](docs/auth-and-invitation/webhook-setup.md). To try billing, use a Dodo **test-mode** account and your own test product IDs. Keep API keys, webhook secrets, and real customer data out of Git; use sample data when trying the app.
