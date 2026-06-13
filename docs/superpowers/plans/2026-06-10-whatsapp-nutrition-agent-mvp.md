# WhatsApp Nutrition Agent MVP Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the WhatsApp-first nutrition logging MVP with mock-first local development and optional R2, OpenAI, and Baileys real-provider paths.

**Architecture:** Keep ingestion, storage, analysis, persistence, and presentation behind package-owned boundaries. The core use case owns meal logging behavior; API and WhatsApp worker are adapters.

**Tech Stack:** pnpm workspace, Nx, TypeScript, Hono, Drizzle/Postgres, Vite React, TanStack Router, TanStack Query, Tailwind CSS, Baileys, Vitest, Oxlint, Oxfmt.

---

## Verified Prerequisites

- Git repo initialized in `D:\College\JTVO\calb-ai`.
- Cloudflare Valvaltrizt account ID: `3f9b5eb4116447a7109cacef6de4320e`.
- Private R2 bucket created and verified: `calb-dev-media`.
- R2 S3 app credentials still need one-time generation and secure capture.
- Neon `DATABASE_URL` was supplied by the user and must not be committed.
- AI provider is mock for the first MVP pass.
- Real Baileys login requires user QR or pairing-code scan.

## Owner Boundaries

- `packages/core` owns the `handleIncomingWhatsAppMessage` invariant.
- `packages/db` owns schema, migrations, and query contracts.
- `packages/storage` owns object keys, local storage, R2 storage, and signed-read behavior.
- `packages/ai` owns food-analysis interfaces and provider outputs.
- `apps/api` owns HTTP validation, media proxy/signed-url routes, and dev mock ingestion.
- `apps/whatsapp-worker` owns provider normalization and Baileys auth state.
- `apps/web` owns dashboard presentation and manual meal editing UX.

## Task 1: Workspace And Tooling

**Files:**

- Create: `package.json`
- Create: `pnpm-workspace.yaml`
- Create: `nx.json`
- Create: `tsconfig.base.json`
- Create: `oxlint.json`
- Create: `.oxfmt.json`
- Create: `.gitignore`
- Create: `.env.example`

- [ ] Add root scripts for `dev:web`, `dev:api`, `dev:wa`, `lint`, `fmt`, `typecheck`, `build`, `test`, and `check`.
- [ ] Install workspace dependencies with pnpm.
- [ ] Verify `pnpm install` succeeds.

## Task 2: Config Package

**Files:**

- Create: `packages/config/package.json`
- Create: `packages/config/tsconfig.json`
- Create: `packages/config/src/env.ts`
- Create: `packages/config/src/env.test.ts`

- [ ] Write failing tests proving server env rejects missing DB URL for API/worker paths, local defaults are available, and Vite client env exposes only `VITE_API_URL`.
- [ ] Implement Zod-backed env parsing with server/client separation.
- [ ] Verify `pnpm --filter @calb/config test` passes.

## Task 3: Database Package

**Files:**

- Create: `packages/db/package.json`
- Create: `packages/db/drizzle.config.ts`
- Create: `packages/db/src/schema.ts`
- Create: `packages/db/src/client.ts`
- Create: `packages/db/src/queries/*.ts`
- Create: `packages/db/src/seed.ts`
- Create: `packages/db/src/schema.test.ts`

- [ ] Write schema tests for enum values, media metadata fields, and daily summary computed query shape.
- [ ] Implement Drizzle schema matching the PRD.
- [ ] Add query functions for users, messages, meal logs, pending clarifications, and dashboard summaries.
- [ ] Add a seed script with sample user, messages, media metadata, and meal logs.

## Task 4: Storage Package

**Files:**

- Create: `packages/storage/package.json`
- Create: `packages/storage/src/storage-provider.ts`
- Create: `packages/storage/src/keys.ts`
- Create: `packages/storage/src/local-storage-provider.ts`
- Create: `packages/storage/src/r2-storage-provider.ts`
- Create: `packages/storage/src/index.ts`
- Create: `packages/storage/src/*.test.ts`

- [ ] Write failing tests for `buildWhatsappMediaKey`, local upload/read/signed URL behavior, and path traversal rejection.
- [ ] Implement local storage with object-key path preservation under `LOCAL_MEDIA_DIR`.
- [ ] Implement R2 storage through S3-compatible SDK with private bucket signed URLs.

## Task 5: AI Package

**Files:**

- Create: `packages/ai/package.json`
- Create: `packages/ai/src/analyzer.ts`
- Create: `packages/ai/src/mock-analyzer.ts`
- Create: `packages/ai/src/openai-analyzer.ts`
- Create: `packages/ai/src/prompts.ts`
- Create: `packages/ai/src/*.test.ts`

- [ ] Write failing tests for mock text/image analysis, low-confidence clarification, and estimate disclaimer fields.
- [ ] Implement mock analyzer as default.
- [ ] Implement OpenAI-compatible analyzer behind `AI_PROVIDER=openai`.

## Task 6: Core Use Case

**Files:**

- Create: `packages/core/package.json`
- Create: `packages/core/src/types/whatsapp.ts`
- Create: `packages/core/src/use-cases/handle-incoming-whatsapp-message.ts`
- Create: `packages/core/src/replies.ts`
- Create: `packages/core/src/*.test.ts`

- [ ] Write failing tests for text meal logging, image meal logging, low-confidence clarification, and outbound reply creation.
- [ ] Implement the use case using DB, AI, storage, and WhatsApp dependencies.
- [ ] Ensure image bytes are stored only through storage and DB stores metadata.

## Task 7: API App

**Files:**

- Create: `apps/api/package.json`
- Create: `apps/api/src/index.ts`
- Create: `apps/api/src/app.ts`
- Create: `apps/api/src/routes/*.ts`
- Create: `apps/api/src/services/*.ts`
- Create: `apps/api/src/*.test.ts`

- [ ] Write failing route tests for `/health`, list/detail routes, media route, meal edit route, dashboard summary, and dev mock ingestion.
- [ ] Implement Hono app with Zod validation and dev-route gating.
- [ ] Wire `POST /dev/mock-whatsapp-message` to the core use case and mock fixtures.

## Task 8: WhatsApp Worker

**Files:**

- Create: `apps/whatsapp-worker/package.json`
- Create: `apps/whatsapp-worker/src/index.ts`
- Create: `apps/whatsapp-worker/src/providers/whatsapp-provider.ts`
- Create: `apps/whatsapp-worker/src/providers/mock-provider.ts`
- Create: `apps/whatsapp-worker/src/providers/baileys-provider.ts`
- Create: `apps/whatsapp-worker/src/handlers/message-handler.ts`
- Create: `apps/whatsapp-worker/src/*.test.ts`

- [ ] Write failing provider-normalization tests for text, image, and unknown messages.
- [ ] Implement mock provider for Codex-safe development.
- [ ] Implement Baileys provider that prints or saves QR output for user scan.

## Task 9: Web Dashboard

**Files:**

- Create: `apps/web/package.json`
- Create: `apps/web/index.html`
- Create: `apps/web/src/main.tsx`
- Create: `apps/web/src/router.tsx`
- Create: `apps/web/src/routes/*.tsx`
- Create: `apps/web/src/components/*.tsx`
- Create: `apps/web/src/lib/api.ts`
- Create: `apps/web/src/styles.css`

- [ ] Generate a dashboard visual concept before final UI implementation.
- [ ] Build app shell, dashboard, meals, meal detail/edit, messages, users, and settings pages.
- [ ] Connect TanStack Query to the Hono API.
- [ ] Verify desktop and mobile browser screenshots against the accepted concept.

## Task 10: Final Verification

- [ ] Run `pnpm check`.
- [ ] Run `pnpm build`.
- [ ] Start API and verify `GET /health`.
- [ ] Start web and verify dashboard renders.
- [ ] POST a mock text message and verify DB user/message/meal log rows.
- [ ] POST a mock image message and verify local media file plus DB metadata.
- [ ] Verify `.env`, `.data`, Baileys auth, R2 secrets, and database credentials are ignored.
- [ ] Record any blocked real-provider checks separately from mock MVP completion.
