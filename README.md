# Fulala Platform (Expo)

Guest ordering and a staff kitchen board share one Expo app, switched by auth state.

**Reviewed 2026-11-27** · 2026-08-10 → 2026-08-11 · 3 commits

- **What it is** — React Native client for Fulala with menu, cart, Stripe checkout, order tracker, and a live kitchen ticket board
- **Focus** — Serve diners and line cooks from a single install instead of maintaining two apps
- **Learning outcome** — Read a state machine as the contract between checkout and the pass, then ship it to iOS, Android, and web
- **Innovation** — A pure TypeScript order state machine owns every transition, so the tracker and KDS cannot disagree about what "preparing" means
- **Build** — 1 day, 3 commits

## Screenshots / evidence

No captured visual surface — the only committed images are third-party Stripe SDK assets inside `ios/Pods`, not app captures

## Run

```bash
npm install
npm start
npm run ios
npm run android
npm run web
npx tsc --noEmit
```

## Details

Convex reactive data, PIN sessions in `expo-secure-store`, Cormorant Garamond / DM Mono / Inter behind a `FontGate`, i18n provider, light and dark themes
