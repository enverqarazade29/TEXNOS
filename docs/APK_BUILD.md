# Android APK (EAS Build)

## Bir dəfə

1. [expo.dev](https://expo.dev) — hesab (pulsuz).
2. Terminal:

```powershell
cd C:\Users\Asus\Documents\GitHub\TexFood\apps\mobile
npm install
npx eas login
npx eas build:configure
```

3. APK buludda:

```powershell
npm run build:apk
```

Bitəndə **expo.dev** → Projects → **texfood** → build → **Download APK**.

## Konfiqurasiya

- `eas.json` → profil **preview** = **APK** (Play Store üçün deyil, telefona birbaixa quraşdırma).
- API: `EXPO_PUBLIC_API_URL` = `https://texnofood.enverqarazade29.workers.dev`
- Android package: `az.texfood.app`

## Telefonda quraşdırma

1. APK-nı telefona köçürün.
2. **Naməlum mənbədən quraşdırma** açıq olsun.
3. Faylı açıb quraşdırın.

## iOS

Sonra: `eas build --platform ios --profile production` (Apple Developer hesabı lazımdır).