# Dungnome web

Next.js front end for the Dungnome realm. No database and no backend: it reads the realm straight from the Gno RPC (`vm/qeval_json`, `vm/qrender`) and sends transactions through the Adena wallet.

```bash
npm install
npm run dev        # http://localhost:3000
npm test           # decoder & API tests (fixtures captured from onyx)
```

> If `npm test` fails with `Cannot find module './rolldown-binding…'` (npm optional-dependency bug), run `npm i --no-save @rolldown/binding-win32-x64-msvc` (or your platform's binding). `next build` is not affected.

Network settings live in `src/lib/config.ts` (defaults to onyx-1); override them with `.env.local` (see `.env.example`).

| Path | What |
|---|---|
| `src/lib/gno/rpc.ts` | ABCI queries over JSON-RPC (CORS is open on the onyx RPC) |
| `src/lib/gno/amino.ts` | Decoder for Amino JSON returned by `vm/qeval_json` |
| `src/lib/dungnome.ts` | Typed realm API: `getStats`, `getFloors`, `getHeroCard`, `getHall`, `getArt` |
| `src/lib/adena.ts` | Adena wallet: connect, switch network, `MsgCall` |
| `scripts/capture-fixtures.mjs` | Refreshes test fixtures from the live chain |
