# TEXFOOD Mobil (Expo)

Node.js LTS quraşdırıldıqdan sonra bu qovluqda:

```bash
npx create-expo-app@latest . --template tabs --yes
npm install expo-secure-store axios
```

API ünvanını `.env` və ya `app.config.ts` içində təyin edin (məs. `EXPO_PUBLIC_API_URL=http://192.168.1.X:3000` — eyni Wi‑Fi-də real telefon üçün kompüterin lokal IP-si).

## Ekranlar (plan)

1. Giriş / Qeydiyyat
2. Restoranlar siyahısı (İmişli)
3. Menyu + səbət
4. Sifariş (nağd / köçürmə / kart seçimi)
5. Sifarişlərim
6. Restoran / kuryer / admin — rola görə ayrıca tablar (Faza 2)