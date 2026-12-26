# TEXFOOD — İmişli üçün çatdırılma

Wolt tipli restoran sifarişi və çatdırılma platforması (İmişli və ətraf rayonlar üçün).

## Rollar

| Rol | Nə edir |
|-----|---------|
| **Müştəri** | Restoran seçir, səbət, sifariş, izləmə |
| **Restoran** | Menyu, qiymət, sifariş qəbul/rədd |
| **Kuryer** | Hazır sifarişi götürür, çatdırır |
| **Admin** | Restoran/kuryer təsdiqi, komissiya, statistika |

## Ödəniş (MVP)

- Nağd (çatdırılanda)
- Köçürmə (sifariş təsdiqindən sonra qəbz/şəkil — admin/restoran təsdiqi)
- Kart (son mərhələdə yerli provayder ilə inteqrasiya)

## Texnologiya

- **Mobil:** Expo (React Native) + TypeScript — bir kod bazası Android və iOS
- **API:** Node.js + Fastify + Prisma
- **DB:** PostgreSQL (məs. Neon)

## Qovluq quruluşu

```
apps/
  mobile/   — müştəri tətbiqi
  partner/  — mağaza / restoran tətbiqi
  courier/  — kuryer tətbiqi
  api/      — hamısı üçün REST API
docs/INTEGRASIYA.md — API cədvəli və sifariş axını
```

## İnkişaf mərhələləri

1. **Faza 1:** API + DB, qeydiyyat/giriş, restoran siyahısı, sadə menyu, sifariş (nağd)
2. **Faza 2:** Restoran və kuryer ekranları, sifariş statusları, push bildirişlər
3. **Faza 3:** Admin paneli (veb), köçürmə təsdiqi, xəritə/ünvan
4. **Faza 4:** Online kart ödənişi

## Lokal işə salma

**1. API** (bir terminal):

```bash
cd apps/api
npm install
copy .env.example .env   # və ya mövcud .env
npm run dev
```

**2. Mobil** (hər tətbiq üçün `npm install`, sonra `npx expo start` — fərqli portda 8082, 8083):

| Qovluq | Kim üçündür |
|--------|-------------|
| `apps/mobile` | Müştəri |
| `apps/partner` | Restoran |
| `apps/courier` | Kuryer |
| `apps/admin` | Admin panel |

`.env`: `EXPO_PUBLIC_API_URL` — lokal `http://SIZIN_IP:3000` və ya tunel/worker: `https://texnofood.enverqarazade29.workers.dev` (təfərrüat: `docs/CLOUDFLARE_TUNNEL.md`)

Telefonda **Expo Go** quraşdırın və QR kodu skan edin.

**Demo hesablar** (seed): `+994501234567` / `demo1234` (admin); yeni müştəri üçün Qeydiyyat.

**Telefon OTP:** qeydiyyatda və istəyə görə girişdə 6 rəqəmli kod. İnkişafda SMS yoxdur — kod `npm run dev` terminalında və ( `OTP_DEV_RETURN_CODE=1` ) mobil ekranda göstərilir.

**Bulud (PC sönülü):** DB Supabase, fayllar R2, mobil ünvan Cloudflare Worker — API buluda (**GitHub lazım deyil:** `docs/DEPLOY_ASAN.md` → Railway; və ya Render: `docs/BULUD_24_7.md`).