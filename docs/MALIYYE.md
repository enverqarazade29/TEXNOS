# TEXFOOD — maliyyə və əməliyyat məntiqi

## Restoran balansı (`RestaurantBalance.balanceAzn`)

| Əlamət | Mənası |
|--------|--------|
| **Mənfi** | Restoran platformaya **borcludur** (komissiya, cərimə) |
| **Müsbət** | Restorana ödənilməli qalıq (nadir; payout sonra) |

**Çatdırılanda (`DELIVERED`):**
- `komissiya = subtotal × commission` (default 15%)
- Ledger: `ORDER_COMMISSION` (restoran −, platform +)

**Qəbuldan sonra restoran ləğv edərsə:** `CANCEL_PENALTY` (məs. 2 ₼).

## Kuryer qazancı (`CourierBalance.balanceAzn`)

- **Müsbət** yığılmış qazanc (çatdırılma haqqı, default 2 ₼ / sifariş).
- `DELIVERED` zamanı `COURIER_EARNING` ledger yazılır.

## Geri ödəniş

1. Müştəri: `POST /customer/orders/:id/refund-request`
2. Admin: `POST /admin/refunds/:orderId/approve` → `paymentStatus=REFUNDED`, audit log

## Köçürmə qəbzi

1. Müştəri: `POST /customer/orders/:id/transfer-proof` + şəkil URL
2. Admin: `PATCH /admin/transfer-proofs/:orderId` → `APPROVED` → `PAID`

## Audit

`GET /admin/audit` — kim nə etdi (ləğv, geri ödəniş, kuryer təyinatı və s.).

## Admin maliyyə

- `GET /admin/finance/restaurants` — borc balansları
- `GET /admin/finance/couriers` — kuryer qazancı