# Metal Price Tracker (Expo + React Native)

![Platform](https://img.shields.io/badge/platform-Android%20%7C%20iOS%20%7C%20Web-2ea44f)
![Expo](https://img.shields.io/badge/Expo-53-blueviolet)
![RN](https://img.shields.io/badge/React%20Native-0.79.x-61dafb)
![License](https://img.shields.io/badge/License-MIT-green)

A React Native app (Expo Router) showing Gold, Silver, Platinum and Palladium prices. Uses GoldAPI for live data with a safe mock fallback. Theme-aware UI, INR formatting, responsive layout for mobile and web.

## Features

- Landing grid with per-tile loaders and error states
- Details screen with previous open/close and timestamps
- Live data via GoldAPI, mock fallback when key missing
- INR currency formatting (FX from USD via open.er-api.com)
- Dark mode cards, haptics, hover lift on web, responsive 1/2-column grid

## Run locally

```bash
npm install
npx expo start
```

Open on web (press `w`) or scan QR in Expo Go.

## Live prices (GoldAPI)

Use either env var or app.json. Clear cache after setting the key.

Option A – env var (recommended for dev/web, PowerShell):

```powershell
$env:EXPO_PUBLIC_GOLD_API_KEY="YOUR_GOLDAPI_KEY"; npx expo start -c
```

Option B – app.json:

```json
{
  "expo": {
    "extra": { "GOLD_API_KEY": "YOUR_GOLDAPI_KEY" }
  }
}
```

Then: `npx expo start -c`

The Home header shows the source: "GoldAPI.io" or "Mock (no API key)".

## Structure

- `app/(tabs)/index.tsx` – Landing grid
- `app/metal/[symbol].tsx` – Details screen
- `app/services/prices.ts` – GoldAPI USD + FX to INR, mock fallback
- `app/utils/format.ts` – Currency/time formatting
- `components/*` – Themed components and cross-platform icons

## Notes

- Do not commit API keys. `.env` is gitignored.
- For production, use EAS secrets or a backend proxy.

## License

MIT

## Screenshots

<p align="center">
  <!-- Replace with real screenshots after pushing the repo -->
  <img alt="Home" src="assets/images/react-logo.png" width="300"/>
</p>
