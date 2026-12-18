# Haziq — Portfolio

A dark nocturnal Japanese-inspired interactive parallax portfolio hosted on Vercel with an independent, persistent visit counter backed by Upstash Redis.

## Project Structure

- `public/index.html` — Easy-to-edit static portfolio page. You can edit, rewrite, or completely replace this file without disturbing your saved visit count.
- `api/visits.ts` — Serverless endpoint (`GET` to read, `POST` to increment) connected to Upstash Redis (`portfolio:visits`).
- `vercel.json` — Keeps static files excluded from serverless function bundles.

## Why the Visit Count Persists Across Code Edits or Deletions

The counter lives in an external Upstash Redis database attached to your Vercel team—not inside Git or your HTML files.

- If you delete or rewrite everything inside `public/index.html`, keep `fetch('/api/visits', { method: 'POST' })` (or point your new page at `/api/visits`) and the count continues seamlessly.
- Even if you delete the entire repository or Vercel project and deploy a new one later, reconnecting the same Upstash Redis store (`KV_REST_API_URL` and `KV_REST_API_TOKEN`) keeps the existing `portfolio:visits` value intact.
