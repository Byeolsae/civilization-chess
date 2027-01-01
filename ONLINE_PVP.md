# Online PvP deployment

Vercel serves the UI. The client calls the Worker directly for gameplay. Account, queue and leaderboard requests pass through same-origin Vercel endpoints so the session cookie stays on the game domain. Each Durable Object broadcasts updates for one room. D1 holds authoritative room snapshots and rankings. Local Vite uses in-memory SQLite.

## Google and Discord sign-in

1. Register a Google web application at [Google Auth Platform](https://console.cloud.google.com/auth/clients) and a Discord application at [Discord Developers](https://discord.com/developers/applications). Use these exact redirect URIs, including the query parameter.

| Provider | Production | Local development |
|---|---|---|
| Google | `https://civilization-chess.vercel.app/api/auth?callback=google` | `http://127.0.0.1:5173/api/auth?callback=google` |
| Discord | `https://civilization-chess.vercel.app/api/auth?callback=discord` | `http://127.0.0.1:5173/api/auth?callback=discord` |

2. Set the following values using Wrangler's interactive prompts. For local development use an ignored `.env.local` with the same keys and restart Vite. Never prefix credentials with `VITE_`, put secrets in command arguments or commit them.

```sh
pnpm dlx wrangler@4.177.0 secret put GOOGLE_CLIENT_ID
pnpm dlx wrangler@4.177.0 secret put GOOGLE_CLIENT_SECRET
pnpm dlx wrangler@4.177.0 secret put DISCORD_CLIENT_ID
pnpm dlx wrangler@4.177.0 secret put DISCORD_CLIENT_SECRET
```

3. Apply D1 migration 0004 and deploy the Worker, then deploy Vercel. Check `/api/auth` for the configured provider names. Verify sign-in, reload, logout and denied consent for each provider. Missing credentials disable that provider. Ranked matchmaking requires at least one configured provider and two different signed-in accounts. Keep the existing deployment until credentials are ready if ranked access needs to remain available.

The Worker requests Google `openid profile` or Discord `identify`. Accounts are separate per provider and store an opaque ID, provider, hashed provider subject and display name. Leaderboards show tags only. No provider tokens are persisted. Browser sessions last 14 days. Pending login requests expire after ten minutes. Logout revokes the current session. The account follows the player across browsers, while guest names and game archives stay local. Legacy browser ranks are not automatically assigned to a new account. Existing room seats remain independent of login.

## Cloudflare deployment

Use Node 24, pnpm and Wrangler 4.177.0. Run `pnpm dlx wrangler@4.177.0 d1 migrations apply civilization-chess-prod --remote` for pending migrations, then `pnpm dlx wrangler@4.177.0 deploy` from the repository root. Deploy Worker changes separately before publishing corresponding Vercel changes. Keep the allowed origin and Worker URL in sync. Check `/api/pvp?health=d1` and run `pnpm exec tsx cloudflare/smoke.mjs` for an unranked live game. The scheduled job removes expired rooms hourly.

## Legacy Redis configuration

The old store is independent. A rollback requires reconciling new rankings, switching the browser endpoint back to the relative API, setting `PVP_BACKEND=redis` and redeploying. No automatic dual writes.

1. In the Vercel Marketplace, connect an Upstash Redis database to `civilization-chess` for Production (and Preview if desired).
2. The server uses the first complete pair in this order: `CHESS_KV_REST_API_URL` + `CHESS_KV_REST_API_TOKEN` (restored production store), `UPSTASH_REDIS_REST_URL` + `UPSTASH_REDIS_REST_TOKEN`, then `KV_REST_API_URL` + `KV_REST_API_TOKEN`.
3. Redeploy after adding environment variables. Never use `VITE_` prefixes for these server secrets.
4. Check `/api/pvp?health=1` for configuration, then `/api/pvp?health=redis` for a live Redis PING. Only a PONG yields HTTP 200 and `connected: true`. Test room creation and a color change to verify writes and atomic updates. Check the store status in Vercel if configured credentials no longer connect. Production never falls back to memory.

Upstash REST and atomic EVAL documentation: https://upstash.com/docs/redis/features/restapi

## Behavior

- Ranked matchmaking requires an active login session. The server reads RP from D1 and chooses the closest eligible player, breaking ties by waiting time. Each player's tolerance starts at 100 RP, grows by 100 every 15 seconds and becomes unlimited at 60 seconds. Both players must be eligible. Colors are random, with standard draft and 5+3 clocks.
- Search refreshes every four seconds. Unmatched entries expire after 15 seconds without contact. A transactional batch claims the two tickets and creates the room. When cancellation races a successful match, the committed match wins. Undelivered matches can be retrieved for 90 seconds. Apply migrations 0002 and 0003 before deploying the Worker.
- Automatic region uses Cloudflare country and continent metadata, defaulting to East Asia in local development or when metadata is missing. Manual preferences persist in the browser. At 30, 60 and 90 seconds the search includes neighboring regions, more continents and all regions respectively. Both players must opt into expansion and meet the time threshold. Local matches take priority, then RP difference. Cross-region games request placement in the longer-waiting player's region. Cloudflare location hints are best effort. All regions share one D1 leaderboard and RP balance.

- After creating a room, the host chooses white or black in the lobby; the guest receives the opposite color. Drafting starts only after color confirmation and both players joining. Invitation links contain only the 8-character room code.
- Participant authentication uses a random 256-bit bearer token stored in that tab's sessionStorage. D1 stores its SHA-256 hash. Refresh resumes the seat. Closing the tab may lose it.
- Draft, passive placements, moves, skills, quizzes and resignation are server-validated. Only each side's turn may act. Client board snapshots and quiz results are never accepted.
- A guarded D1 update and SQL trigger commit the room revision and both ratings atomically. Mutation retries carry a request ID for deduplication.
- WebSockets authenticate in the first message. Clients request clock updates, reconnect on disconnect and poll over HTTP during recovery.
- Rooms expire after 24 hours. New friend rooms are unranked. Ranked matches use the account ID resolved from a server session. Guests can view the global top 100. Signed-in players can also see their own position outside the top 100.
- Clocks use server elapsed time and pause during passive placement. Sphinx answers/timeouts are judged on the server.
- Sandstorm is still a visual fog effect; the complete game history is sent to both players. This is a friends-play alpha, not a hidden-information tournament protocol.
- The Worker checks browser origins, request size and per-IP rate limits. Check Cloudflare usage regularly, especially D1 row reads and Worker requests.

## Local verification

Run `pnpm dev` with Node 24. The Vite plugin runs migrations against disposable in-memory SQLite. For matchmaking use separate browser profiles and sign in to two distinct accounts. A restart clears local data.

Run `pnpm test` and `pnpm build`. `tests/onlineRooms.test.ts` covers independent HTTP clients, seat takeover, concurrent joins/commands, stale revisions, retry deduplication, draft authorization, placement, move/skill validation, server clocks, resignation and Sphinx result forgery.
