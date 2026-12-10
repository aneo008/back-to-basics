# B2B: Back 2 Basics

A personal dance-practice tool. Prop your phone up, roll a prompt, then dance.

- **Freestyle:** a random energy, 1–5 body parts, a height and a texture to build a freestyle around.
- **Party Moves:** 1–5 random party moves (Down Bounce, Up Bounce, Others) to link together.
- **Edit lists:** switch any move on or off to focus your practice, and add or delete your own moves.

This is a rebuild, as an installable web app, of the original 2020 Android app.

**Live:** https://aneo008.github.io/back-to-basics/

## Install on your phone

Open the link above in your phone's browser, then:

- **iPhone (Safari):** Share → Add to Home Screen.
- **Android (Chrome):** ⋮ menu → Add to Home screen / Install app.

It then opens full-screen like an app, works offline, and keeps the screen awake while you practise.
Your lists are saved on that phone, in that browser.

## Development

```bash
npm install
npm run dev        # local dev server
npm test           # unit and component tests (Vitest)
npm run build      # production build into dist/
npm run e2e        # layout fit checks at 360×640 (Playwright, after a build)
node scripts/make-icons.mjs   # regenerate app icons from the original splash art
```

Design and plan: `docs/superpowers/specs/` and `docs/superpowers/plans/`.

## One-time GitHub setup (owner)

1. Settings → General → Danger Zone → **Change visibility → Public** (free GitHub Pages needs a public repo).
2. Settings → Pages → Build and deployment → Source: **GitHub Actions**.

After that, every push to `main` tests, builds and deploys automatically.

## Credits

- Fonts: Anton, Permanent Marker and Inter, under the SIL Open Font License, bundled via Fontsource.
- Dancer artwork © aneo008.
- Code: [MIT](LICENSE).
