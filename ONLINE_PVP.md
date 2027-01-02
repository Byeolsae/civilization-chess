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

- Both matchmaking and friend rooms award points for completed games between distinct browser identities. Missing or shared browser keys disable scoring. Automatic matchmaking requires a browser ranking key. The server reads RP from D1 and chooses the closest eligible player, breaking ties by waiting time. Each player's tolerance starts at 100 RP, grows by 100 every 15 seconds and becomes unlimited at 60 seconds. Both players must be eligible. Colors are random, with standard draft and 5+3 clocks.
- Search refreshes every four seconds. Unmatched entries expire after 15 seconds without contact. A transactional batch claims the two tickets and creates the room. When cancellation races a successful match, the committed match wins. Undelivered matches can be retrieved for 90 seconds. Apply migrations 0002 and 0003 before deploying the Worker.
- Automatic region uses Cloudflare country and continent metadata, defaulting to East Asia in local development or when metadata is missing. Manual preferences persist in the browser. At 30, 60 and 90 seconds the search includes neighboring regions, more continents and all regions respectively. Both players must opt into expansion and meet the time threshold. Local matches take priority, then RP difference. Cross-region games request placement in the longer-waiting player's region. Cloudflare location hints are best effort. All regions share one D1 leaderboard and RP balance.

- After creating a room, the host chooses white or black in the lobby; the guest receives the opposite color. Drafting starts only after color confirmation and both players joining. Invitation links contain only the 8-character room code.
- Participant authentication uses a random 256-bit bearer token stored in that tab's sessionStorage. D1 stores its SHA-256 hash. Refresh resumes the seat. Closing the tab may lose it.
- Draft, passive placements, moves, skills, quizzes and resignation are server-validated. Only each side's turn may act. Client board snapshots and quiz results are never accepted.
- A guarded D1 update and SQL trigger commit the room revision and both ratings atomically. Mutation retries carry a request ID for deduplication.
- WebSockets authenticate in the first message. Clients request clock updates, reconnect on disconnect and poll over HTTP during recovery.
- Rooms expire after 24 hours. The server keeps rankings separately. A browser-local key identifies a player across rooms. Only two distinct ranking identities can score. A player who clears site data loses access to that identity. The leaderboard lists up to 100 players by RP and shows the requesting player’s rank even outside that range. Browser identities cannot be recovered. Google and Discord sign-in are disabled. Migration 0005 stores explicitly saved public names separately from ratings. Clearing a name removes its public label. Keep migration 0004 and existing account records.
- Clocks use server elapsed time and pause during passive placement. Sphinx answers/timeouts are judged on the server.
- Sandstorm is still a visual fog effect; the complete game history is sent to both players. This is a friends-play alpha, not a hidden-information tournament protocol.
- The Worker checks browser origins, request size and per-IP rate limits. Check Cloudflare usage regularly, especially D1 row reads and Worker requests.

## Local verification

Run `pnpm dev` with Node 24. The Vite plugin runs migrations against disposable in-memory SQLite. For matchmaking use separate browser profiles so each has a different ranking key. A restart clears local data.

Run `pnpm test` and `pnpm build`. `tests/onlineRooms.test.ts` covers independent HTTP clients, seat takeover, concurrent joins/commands, stale revisions, retry deduplication, draft authorization, placement, move/skill validation, server clocks, resignation and Sphinx result forgery.

## Online deadlines

- Each ban, civilization or skill selection has 30 seconds. Auto-picks honor scope and prefer implemented options. A disconnected player pauses drafting. Reconnecting restarts the selection timer.
- The production Durable Object tracks socket close events, five-second pings and HTTP fallback activity. Silence for 15 seconds is treated as disconnection when there is no explicit close. A seat then has 60 seconds to return. The match clock continues, and the first deadline decides the outcome.
- Before play, departure closes the room without RP and the remaining automatic-match browser resumes searching with its saved preferences. During play, explicit departure resigns. Refreshing the same tab retains its token.
- Server alarms resolve unanswered riddles, clock expiry and disconnections even when neither player polls. The local memory endpoint resolves game deadlines on requests and has no Durable Object presence monitoring.
- Run `pnpm exec tsx cloudflare/smoke.mjs --deadlines` for reconnect, ping and auto-pick, or `pnpm exec tsx cloudflare/smoke.mjs --forfeit` for the full disconnect timeout. Both use private unranked production rooms.
