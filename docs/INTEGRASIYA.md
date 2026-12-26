# TEXFOOD — 3 tətbiq + bir API

Hamısı **eyni backend**-ə (`apps/api`) qoşulur. Mobil tətbiqlərdə `EXPO_PUBLIC_API_URL` server ünvanıdır.

```text
                    ┌─────────────────┐
   Müştəri app ────►│                 │
   (apps/mobile)    │   TEXFOOD API   │◄──── Neon PostgreSQL
                    │   (REST JSON)   │
   Mağaza app ─────►│   port 3000     │
   (apps/partner)   │                 │
                    └────────▲────────┘
   Kuryer app ──────────────┘
   (apps/courier)

Sifariş axını:
  PENDING → ACCEPTED → PREPARING → READY → PICKED_UP → DELIVERED
     │          │           │         │          │            │
  Müştəri   Mağaza      Mağaza    Mağaza     Kuryer       Kuryer
```

## Autentifikasiya

`POST /auth/login` və `POST /auth/register` — cavabda **JWT token**.

Sonrakı sorğularda başlıq:

`Authorization: Bearer <token>`

Token içində **rol**: `CUSTOMER` | `RESTAURANT` | `COURIER` | `ADMIN`

## Müştəri (`apps/mobile`)

| Əməliyyat | API |
|-----------|-----|
| Restoranlar | `GET /restaurants` |
| Menyu + şəkil | `GET /restaurants/:id/menu` |
| Sifariş | `POST /orders` |
| Sifarişlərim + izləmə | `GET /orders/mine`, `GET /orders/:id` |
| Push token | `POST /me/push-token` `{ "token": "..." }` |

## Mağaza / restoran (`apps/partner`)

| Əməliyyat | API |
|-----------|-----|
| Mənim restoranım | `GET /partner/restaurant` |
| Gələn sifarişlər | `GET /partner/orders` |
| Qəbul (+ hazırlıq dəq) | `PATCH /partner/orders/:id` `{ "action": "accept", "prepMinutes": 25 }` |
| Rədd | `{ "action": "reject", "reason": "..." }` |
| Növbəti mərhələ | `{ "action": "status", "status": "PREPARING" \| "READY" }` |
| Menyu | `GET /partner/menu` |
| Məhsul şəkili/qiymət | `PATCH /partner/menu/items/:id` body: `{ "imageUrl": "https://...", "priceAzn": 7 }` |

## Kuryer (`apps/courier`)

| Əməliyyat | API |
|-----------|-----|
| Onlayn/offline | `PATCH /courier/me` body: `{ "isOnline": true }` |
| Hazır sifarişlər | `GET /courier/orders/available` |
| Götürdüm | `POST /courier/orders/:id/accept` |
| Çatdırdım | `PATCH /courier/orders/:id` body: `{ "status": "DELIVERED" }` |
| Aktiv sifarişlər | `GET /courier/orders/mine` |

## Məhsul şəkilləri

- Hazırda: `imageUrl` — internetdə olan link (mağaza panelində yapışdırırsınız).
- Sonra: bulud saxlama (S3/Neon Storage) + `POST /partner/media` yükləmə əlavə edilə bilər.

## Demo hesablar (seed)

| Rol | Telefon | Şifrə |
|-----|---------|-------|
| Müştəri | qeydiyyat ilə | — |
| Mağaza | +994507654321 | demo1234 |
| Kuryer | +994501111111 | demo1234 |
| Admin | +994501234567 | demo1234 |