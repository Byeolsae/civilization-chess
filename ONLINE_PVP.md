# Online PvP deployment

Vercel serves the UI. The production client calls the Worker in `src/onlineEndpoint.ts` directly. Vercel's production `/api/pvp` proxies older HTTP clients to the same Worker. Each Durable Object broadcasts updates for one room. D1 holds authoritative room snapshots and rankings. Local Vite tests use memory.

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

- After creating a room, the host chooses white or black in the lobby; the guest receives the opposite color. Drafting starts only after color confirmation and both players joining. Invitation links contain only the 8-character room code.
- Participant authentication uses a random 256-bit bearer token stored in that tab's sessionStorage. D1 stores its SHA-256 hash. Refresh resumes the seat. Closing the tab may lose it.
- Draft, passive placements, moves, skills, quizzes and resignation are server-validated. Only each side's turn may act. Client board snapshots and quiz results are never accepted.
- A guarded D1 update and SQL trigger commit the room revision and both ratings atomically. Mutation retries carry a request ID for deduplication.
- WebSockets authenticate in the first message. Clients request clock updates, reconnect on disconnect and poll over HTTP during recovery.
- Rooms expire after 24 hours. The server keeps rankings separately. A browser-local key identifies a player across rooms. Only two distinct ranking identities can score. A player who clears site data loses access to that identity. The leaderboard lists up to 100 players by RP and shows the requesting player’s rank even outside that range. Account recovery and matchmaking are not available.
- Clocks use server elapsed time and pause during passive placement. Sphinx answers/timeouts are judged on the server.
- Sandstorm is still a visual fog effect; the complete game history is sent to both players. This is a friends-play alpha, not a hidden-information tournament protocol.
- The Worker checks browser origins, request size and per-IP rate limits. Check Cloudflare usage regularly, especially D1 row reads and Worker requests.

## Local verification

Run `pnpm dev`. The Vite plugin mounts the same API with an in-memory room store. Use two fresh tabs (independent sessionStorage), choose Online PvP, create/join, draft, place terrain, move and refresh. A dev-server restart clears local rooms.

Run `pnpm test` and `pnpm build`. `tests/onlineRooms.test.ts` covers independent HTTP clients, seat takeover, concurrent joins/commands, stale revisions, retry deduplication, draft authorization, placement, move/skill validation, server clocks, resignation and Sphinx result forgery.
