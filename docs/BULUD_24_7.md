# TEXFOOD bulud (PC sönülü də işləsin)

## Nə harada işləyir?

| Komponent | Xidmət | PC lazımdır? |
|-----------|--------|--------------|
| Verilənlər bazası | **Supabase** PostgreSQL | Xeyr |
| Şəkillər | **Cloudflare R2** | Xeyr |
| Sabit mobil ünvan | **Cloudflare Worker** `texnofood` | Xeyr |
| **API məntiqi** (sifariş, auth…) | **Render** (və ya Fly/Railway) Node server | Xeyr |

**Workers Fastify+Prisma işlətmir** — ona görə API ayrıca kiçik bulud serverdə qalır; Supabase + R2 + Worker ona qoşulur.

```
Mobil tətbiq
    → https://texnofood.enverqarazade29.workers.dev   (Cloudflare Worker)
    → https://texfood-api.onrender.com                   (Render — daimi API)
        → Supabase (DB)
        → Cloudflare R2 (upload)
```

**Tunnel və `npm run dev` artıq lazım deyil** (yalnız kod yazanda lokal test üçün).

---

## 1. API-ni Render-ə qoyun (bir dəfə)

1. Kodu **GitHub**-a push edin ([`share` skill](../README.md) və ya özünüz).
2. [render.com](https://render.com) → **Sign up** → GitHub bağlayın.
3. **New** → **Blueprint** → TEXFOOD repo → `render.yaml` oxusun  
   və ya **New Web Service** → Docker → Root: `apps/api`, Dockerfile path: `Dockerfile`.
4. **Environment** — `apps/api/.env`-dəki dəyərləri əlavə edin (ən azı):

| Dəyişən | Qeyd |
|---------|------|
| `DATABASE_URL` | Supabase **pooler** URI (`aws-1-eu-west-1...`) |
| `JWT_SECRET` | Güclü təsadüfi mətn |
| `R2_ENDPOINT`, `R2_BUCKET`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_PUBLIC_BASE_URL` | Cloudflare R2 |
| `GOOGLE_CLIENT_IDS`, `APPLE_CLIENT_ID` | Sosial giriş (istəyə görə) |
| `PUBLIC_API_URL` | `https://texnofood.enverqarazade29.workers.dev` |
| `OTP_DEV_RETURN_CODE` | `0` (real istifadəçilər üçün OTP ekranda görünməsin) |

5. **Deploy** bitəndə URL alırsınız, məs: `https://texfood-api.onrender.com`  
   Yoxlayın: `https://texfood-api.onrender.com/health` → `texfood-api` JSON.

**Pulsuz plan:** ~15 dəq işləməyəndə yatır; ilk sorğu 30–60 san gecikə bilər. Davamlı iş üçün Render **Starter** və ya **Fly.io**.

---

## 2. Cloudflare Worker — sabit ünvan

Worker kodu: `cloudflare/texfood-proxy/dashboard-worker.js` (Hello World **yox**).

**Settings → Variables → Secret:**

| Ad | Dəyər |
|----|--------|
| `API_ORIGIN` | `https://texfood-api.onrender.com` |

(Sonunda `/` olmasın. Render URL-inizi yazın.)

Deploy → `https://texnofood.enverqarazade29.workers.dev/health` işləməlidir.

---

## 3. Mobil

`.env` artıq worker URL-dir:

`EXPO_PUBLIC_API_URL=https://texnofood.enverqarazade29.workers.dev`

Expo: `npx expo start -c`

---

## Təhlükəsizlik

- `.env` və Render dashboard xaricində şifrə/açar paylaşmayın.
- DB və R2 açarlarını əvvəl çatda açıbsınızsa — **rotate** edin.

---

## Yalnız Supabase + Cloudflare?

- **Supabase** = DB (+ istəsəniz gələcəkdə Supabase Auth / Storage).
- **Cloudflare** = R2 + Worker (ön qapı).
- **API kodu** Node üçündür — onu **Render/Fly** kimi yerdə saxlamaq mütləqdir; ya hamısını Edge-ə **yenidən yazmaq** lazımdır (aylar çəkə bilər).

Hazır yol: Render + mövcud `apps/api` — ən az iş, PC asılılığı yoxdur.