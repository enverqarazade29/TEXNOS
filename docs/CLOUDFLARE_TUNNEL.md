# Cloudflare: Tunnel + Worker (`texnofood`)

| | |
|---|---|
| **Account ID** | `14b30070f8d9a8852788875f725fa21c` |
| **workers.dev** | `enverqarazade29.workers.dev` |
| **API (mobil)** | `https://texnofood.enverqarazade29.workers.dev` |

R2 endpoint-inizdə də eyni Account ID görünür — bu eyni Cloudflare hesabıdır.

Node.js API (Fastify) **Workers-da birbaşa işləmir**.

**PC sönülü işləsin:** API **Render**-də saxlanılır — `docs/BULUD_24_7.md`. Worker `API_ORIGIN` = `https://texfood-api.onrender.com` (tunnel yox).

Yalnız lokal inkişaf üçün tunnel:

```
Telefon → https://texnofood.enverqarazade29.workers.dev  →  Worker proxy
         → https://….trycloudflare.com (tunnel)          →  localhost:3000 API
```

## 1. API lokal

```powershell
cd apps\api
npm run dev
```

## 2. Tunnel (2-ci terminal)

```powershell
cd C:\Users\Asus\Desktop\TEXFOOD
.\scripts\tunnel-quick.ps1
```

Çıxışda `https://….trycloudflare.com` — **kopyalayın** (hər dəfə tunnel açanda dəyişə bilər).

## 3. Worker deploy (bir dəfə + tunnel dəyişəndə secret)

```powershell
cd cloudflare\texfood-proxy
npm install
npx wrangler login
npx wrangler secret put API_ORIGIN
# dəyər: tunnel URL (slash olmadan), məs. https://abc-xyz.trycloudflare.com

npm run deploy
```

Yoxlama: [https://texnofood.enverqarazade29.workers.dev/health](https://texnofood.enverqarazade29.workers.dev/health) — `texfood-api` JSON, **Hello World deyil**.

Tunnel URL dəyişibsə yalnız `wrangler secret put API_ORIGIN` təkrarlayın.

## 4. PUBLIC_API_URL

Mobil və API `.env`:

```text
https://texnofood.enverqarazade29.workers.dev
```

Avtomatik:

```powershell
.\scripts\set-public-api-url.ps1 -Url "https://texnofood.enverqarazade29.workers.dev"
```

Expo: `npx expo start -c` (cache təmiz).

## API “Cloudflare-də” necə işləyir?

Fastify + Prisma **Workers-da birbaşa quraşdırıla bilməz**. Texniki model:

1. **API** — sizin PC-də (və ya gələcəkdə VPS/host): `npm run dev` / `npm start`
2. **cloudflared tunnel** — bu API-ni internetə çıxarır
3. **Worker `texnofood`** — sabit `https://texnofood.enverqarazade29.workers.dev` ünvanı tunnelə proxy edir

Avtomat skript: `.\scripts\cloudflare-api.ps1`  
Dashboard üçün kod: `cloudflare\texfood-proxy\dashboard-worker.js`

## Qeydlər

- Kompüter sönülü / API dayanıbsa worker **502** qaytarır.
- İstehsal üçün: named tunnel + öz domeniniz və ya API-ni cloud host-da saxlayın.
- `PUBLIC_API_URL` — şəkil linkləri üçün (R2 işləyəndə əsasən R2 public URL istifadə olunur).