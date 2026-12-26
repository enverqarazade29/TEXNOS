# GitHub olmadan API-ni buluda qoymaq (ən asan yol)

Render çox vaxt **GitHub repo** istəyir. **Railway** isə kompüterdən birbaşa yükləyir — Git quraşdırmaq lazım deyil.

```
Mobil → Cloudflare Worker → Railway API → Supabase + R2
```

Deploy bitəndən sonra **PC sönülü də işləyir** (yalnız bir dəfə `railway up` edirsən).

---

## 1. Railway hesabı

1. [railway.app](https://railway.app) → **Login** (Google ilə də olar).
2. Kompüterdə terminal (PowerShell):

```powershell
cd C:\Users\Asus\Desktop\TEXFOOD\apps\api
npx @railway/cli login
```

Brauzer açılır → girişi təsdiqlə.

---

## 2. Layihə yaradıb deploy

```powershell
cd C:\Users\Asus\Desktop\TEXFOOD\apps\api
npx @railway/cli init
# Sorğu: Create new project → ad məs. texfood-api

npx @railway/cli up
```

İlk deploy 3–8 dəq çəkə bilər (Dockerfile ilə).

---

## 3. Environment (secrets)

[Railway Dashboard](https://railway.app/dashboard) → **texfood-api** → **Variables** → **RAW Editor**  
və ya skript:

`apps\api\render.env.example` siyahısındakı dəyişənləri əlavə et (dəyərləri öz `.env`-dən kopyala).

Mütləq:

- `DATABASE_URL`
- `JWT_SECRET`
- `R2_*`
- `PUBLIC_API_URL` = `https://texnofood.enverqarazade29.workers.dev`
- `OTP_DEV_RETURN_CODE` = `0`
- `NODE_ENV` = `production`

**Variables əlavə etdikdən sonra** service avtomatik yenidən deploy olur.

---

## 4. Public URL

Dashboard → service → **Settings** → **Networking** → **Generate Domain**

Alırsan məs: `https://texfood-api-production-xxxx.up.railway.app`

Yoxla: `/health` → `texfood-api` JSON.

---

## 5. Cloudflare Worker

Worker **Secret `API_ORIGIN`** = Railway URL (slash olmasın).

Kod: `cloudflare/texfood-proxy/dashboard-worker.js` → Deploy.

---

## Kod dəyişəndə

```powershell
cd C:\Users\Asus\Desktop\TEXFOOD\apps\api
npx @railway/cli up
```

GitHub lazım deyil.

---

## Alternativ: yalnız brauzer + GitHub (Git yox)

Əgər Render istəyirsən, amma Desktop istəmirsen:

1. [github.com/new](https://github.com/new) → repo `texfood` (Public).
2. **Add file → Upload files** → `TEXFOOD` qovluğundan faylları seç (**node_modules** seçmə).
3. Render → Connect GitHub → Blueprint.

Bu da GitHub istifadə edir, amma **proqram quraşdırmaq olmur**.

---

## Render vs Railway

| | Render Blueprint | Railway `up` |
|--|------------------|--------------|
| GitHub | Bəli | **Xeyr** |
| Pulsuz | Var (yatır) | Limitli kredit |
| Sizin vəziyyət | Repo yoxdur | **Tövsiyə** |