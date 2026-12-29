# Cloudflare Ecosystem — solanaflipper.stream

Cloudflare Worker gateway for upload and management via your domain.

## Live links

- **Worker (workers.dev):** `https://<worker-name>.<subdomain>.workers.dev`
- **Domain:** `solanaflipper.stream` (custom-domain binding requires extended token rights)
- **GitHub:** `https://github.com/<username>/cloudflare-ecosystem`

## Endpoints

| Method | Path | Purpose |
|---|---|---|
| GET | `/` | Dashboard HTML |
| GET | `/api/status` | Runtime info (colo, version, env) |
| GET | `/api/fetch?url=...` | Server-side fetch proxy |
| POST | `/api/upload` | Accept multipart/form-data (echo + size guard) |
| GET | `/api/deploy` | Deployment manifest |

Example:

```bash
curl https://<worker-name>.<subdomain>.workers.dev/api/status
curl "https://<worker-name>.<subdomain>.workers.dev/api/fetch?url=https://example.com"
```

## Deploy

```bash
cd vitalya-cloudflare
CLOUDFLARE_API_TOKEN=$(cat secrets/cloudflare-api-token.key) \
wrangler deploy
```

## Bind custom domain `solanaflipper.stream`

The current token has Workers rights only, without DNS. Create a new token:

1. Cloudflare Dashboard -> My Profile -> API Tokens -> Create Token.
2. Template **Edit Cloudflare Workers** (or custom with these rights):
   - Account -> Workers Scripts -> Edit
   - Zone -> Workers Routes -> Edit
   - Zone -> DNS -> Edit
3. Replace `secrets/cloudflare-api-token.key`.
4. Run `wrangler deploy`.

Or bind manually via Dashboard:

**Workers & Pages -> `<worker-name>` -> Settings -> Domains & Routes -> Add -> Custom Domain -> `solanaflipper.stream`**.

## Account settings (placeholders)

- Account ID: `<cloudflare-account-id>`
- Zone ID (`solanaflipper.stream`): `<cloudflare-zone-id>`
- Worker name: `vitalya-cloudflare`
- R2: not enabled (activate in Dashboard)
- KV: not available with current token

## Secrets (local, never committed to git)

- `secrets/cloudflare-api-token.key` — Cloudflare API Token
- `secrets/cloudflare-api-key.key` — Cloudflare API Key (reserve)
- `secrets/github-token.key` — GitHub Personal Access Token

## Structure

```
vitalya-cloudflare/
├── wrangler.toml
└── src/
    └── worker.js
```
