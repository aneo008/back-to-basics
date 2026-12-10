# Back 2 Basics (web): design

Status: draft for approval · Date: 2026-12-10 · Owner: aneo008

## 1. Intent and why

Back 2 Basics ("B2B") is a personal dance-practice tool. You roll a random
prompt, then dance to it, so practice pushes you outside your habits:

- **Freestyle trainer:** a random energy, a set of body parts, a height and a
  texture to build a freestyle around.
- **Party Moves trainer:** 1–5 random party moves to link together, grouped
  by bounce type.

The owner built the original in 2020 as a rough Expo (React Native) mock-up
(Android APK, version 2.0) and never finished it. This rebuild keeps the same
features and makes the app **professionally designed**: smooth, polished,
and award-level in how it looks and feels. The owner is the only user.

**How it's used (owner's words):** the phone is propped up nearby; roll one
prompt, then dance. So the result screen is the app. It has to be readable
from a couple of metres away, and getting the next prompt takes one tap.

## 2. Goals, non-goals, anti-goals

**Goals**
- The same two trainers and the same default data as the original (section 9).
- A full-screen result screen you can read from a couple of metres, with a
  one-tap re-roll.
- A short, satisfying reveal animation, so each roll feels like an event.
- Every list item can be switched on or off, so you can focus on some moves.
  You can add custom items and delete your own.
- Installable to the phone home screen, works offline, and the screen stays
  awake while you practise.
- The five bugs found in the original are fixed (section 10).

**Non-goals**
- Accounts, sync between devices, sharing lists, or multiple users.
- New training features: timers, music, video, history or stats.
- A native Android or iOS build.
- Importing data from the old app. Its custom items lived on the old phone
  and can't be reached.

**Anti-goals** (failures even if it technically works)
- Results that need scrolling, or text too small to read from a few metres.
- A reveal that makes you wait. It must be under a second.
- Any roll that shows a blank or "undefined" result.
- Jank: dropped frames on the reveal, layout jumps, or flashes of unstyled
  fonts.
- A home or menu screen sitting between opening the app and rolling.

## 3. Constraints

- **Hosting:** GitHub Pages from the **public** repo `aneo008/back-to-basics`,
  served at `https://aneo008.github.io/back-to-basics/`. Every asset path has
  to work under the `/back-to-basics/` base path.
- **Owner actions:** this coding session can't change repo settings. The owner
  makes the repo public and sets Settings → Pages → Source to "GitHub Actions".
- **Fonts:** don't use Bradley Hand (commercial, © ITC). Use only free fonts
  under the Open Font License, bundled with the app so they work offline.
- **Images:** the owner confirmed they hold the rights to the original dancer
  icon and splash art, so both may be reused.
- **Storage:** browser `localStorage` only. Data belongs to each device and
  each browser.
- **Orientation:** portrait-first, from phones around 360 px wide up to
  tablets. Desktop just centres the phone layout.

## 4. Approaches considered

| | Approach | Trade-off |
|---|---|---|
| **Picked** | **React + Vite + TypeScript, Motion for animation, vite-plugin-pwa** | Familiar to the owner (the original was React). Motion gives smooth, interruptible animation. Static build suits GitHub Pages. A slightly bigger download than the alternatives, cached after the first visit. |
| | Svelte + Vite | Smaller, with built-in transitions. A different code style from the owner's React original, and a smaller ecosystem. |
| | Plain HTML/CSS/JS | The lightest. The edit screen (toggles, focus actions, persistence) gets fiddly and is hard to keep polished. |
| Dropped | Expo / React Native for web | Would also ship Android, but its web output is harder to make feel premium, and premium feel is the point. |
| Dropped | Server-based app | No need for accounts or sync. |

**Why the owner picked the first:** smooth animation, familiar code, and
nothing extra to run.

## 5. Decided by the owner

- **Look:** "spray wall". Near-black textured concrete, huge condensed poster
  type, a marker-style logo, and the dancer art faint in the background.
- **Colour per category (style 1, "coloured words"):** each result word is set
  in its category's colour.
- **Palette:**
  - Brand: orange `#ff6a3d`, used for the logo accent and the roll button only.
  - Freestyle: Energy **light blue** (its own colour, not the orange),
    Body pink `#ff5d8f`, Height mint `#7cf2c4`, Texture yellow `#ffd23f`.
  - Party Moves: Down Bounce pink, Up Bounce mint, Others yellow.
- **Party Moves screen:** category chips (All · Down · Up · Others) at the top,
  results grouped under their category heading and coloured to match.
- **List editing:** every item has an on/off switch for focus. Built-ins can be
  switched off but never deleted. Custom items can be deleted.
- **Practice flow:** big full-screen result, one-tap roll, screen stays on,
  fast reveal, settings out of the way.
- **Reference mockup:** `docs/design/mockups/02-spray-wall-colour.html`.
  Phone 1 is the Freestyle screen and phone 3 the Party screen. Phone 2 shows
  an alternative the owner turned down.

## 6. Screens and behaviour

### 6.1 Trainer screen (the app opens here)
Opens on whichever trainer was used last (the first visit opens Freestyle).

```
 ┌───────────────────────────┐
 │ Back 2 Basics         ⚙︎  │  logo (marker font), settings icon
 │ [FREESTYLE]  party        │  segmented switch, remembered
 │  (Party only: ALL DOWN UP OTHERS chips)
 │   ENERGY   100%           │  label: small caps, muted
 │   BODY     CHEST          │  value: big poster type, category colour
 │            LEFT SHOULDER  │
 │   HEIGHT   B2             │
 │   TEXTURE  HIT DRAG       │
 │ [   ROLL AGAIN   ] [−2+]  │  thumb zone
 └───────────────────────────┘
```

- **Count stepper (−N+):** 1–5, saved separately for each trainer.
  Freestyle defaults to 2, Party to 3.
  - In Freestyle, N is the number of body parts. Energy, Height and Texture
    always get one value each.
  - In Party, N is the number of moves.
- **Party category chips:** single-select (All, Down Bounce, Up Bounce,
  Others), remembered. Default: All.
- **Before the first roll** (empty state): the dancer art, a short line ("Tap
  roll to get your first prompt"), and the button reads ROLL.
- **Roll:** results animate in one by one, as described in 6.4.
  - Body parts and Party moves are drawn without repeats within one roll.
  - For Party "All", draw from all switched-on moves together, then group the
    results under their category headings in the order Down Bounce, Up
    Bounce, Others. Leave out empty groups.
- **Not enough items switched on:** if N is larger than the number of items
  available, roll everything available and show a small notice ("Only 2
  moves on in Up Bounce"). Never show a blank. Because of the last-item rule
  in 6.2, a category can only end up with nothing switched on if the saved
  data is damaged. As a safeguard, if that happens, turn the roll button
  into a link to the edit screen.
- **Screen stays awake** (Screen Wake Lock API) while a trainer screen is
  showing. Request the lock again when the tab becomes visible again. If the
  browser doesn't support it, quietly do nothing.
- **Fit:** results must fit without scrolling on a 360 × 640 screen with N = 5.
  When N is 4 or more, scale the value type down in steps.

### 6.2 Settings / Edit lists (⚙︎)
A full-screen sheet over the trainer, with a Freestyle | Party switch at the
top that starts on the current trainer.

```
 ← Edit lists          [Freestyle | Party]
 BODY  (6 of 9 on)         All on · All off
  ● Head              [on ]
  ○ LH                [off]   greyed
  ● Spin arm      ✕   [on ]   custom, deletable
  [ + add to Body…        ]
 …more categories…
 ─────────────
 Reset to defaults
```

- **Category order:** Freestyle shows Energy, Body, Height, Texture. Party
  shows Down Bounce, Up Bounce, Others.
- **Toggle** on any item. The last switched-on item in a category can't be
  switched off; tapping it gives a gentle shake and a hint.
- **"All on" / "All off"** for each category. "All off" leaves the first item
  on and says so.
- **Focus:** long-press an item, or use its menu, and choose "Only this on",
  to quickly focus a category on one item. (The playback mentioned an "Only
  these" action; this per-item form is the builder's call, section 8.)
- **Add:** a text field at the bottom of each category. Trim whitespace,
  refuse empty input, and refuse a name already in that category (case
  doesn't matter). The new item is switched on.
- **Delete:** custom items only, with a ✕ and a 5-second "Undo" toast instead
  of a blocking confirmation.
- **Reset to defaults:** a confirmation dialog with two choices:
  - "Reset switches": every built-in on, custom items kept.
  - "Reset everything": also deletes custom items.

### 6.3 Install and offline
- PWA manifest: name "Back 2 Basics", short name "B2B", `display:
  standalone`, portrait, theme and background colour `#121110`.
- Icons made from the owner's dancer art at 192 and 512 px, plus a maskable
  version.
- A service worker precaches all assets, so the app works fully offline after
  the first visit.

### 6.4 Motion
- **Reveal:** each result appears in turn, about 60–80 ms apart, with a quick
  "spray" entrance (fade, scale from about 1.06, slight blur clearing) in
  under 200 ms each. The whole reveal finishes in under 800 ms. Rolling again
  mid-reveal interrupts it cleanly.
- **Roll button:** pressed state with a quick squash and a glow pulse.
- **Trainer switch and settings sheet:** shared-layout or slide transitions
  of 250 ms or less.
- **Reduced motion** (`prefers-reduced-motion`): crossfades only.
- **Frame rate:** animate only transform, opacity and filter, so a mid-range
  phone holds 60 fps.

## 7. Data model

```ts
type Trainer = 'freestyle' | 'party';
type CategoryId =
  | 'energy' | 'body' | 'height' | 'texture'   // freestyle
  | 'down' | 'up' | 'others';                  // party
interface Item { id: string; label: string; category: CategoryId;
                 builtIn: boolean; enabled: boolean; }
interface Saved { version: 1; items: Item[];
                  lastTrainer: Trainer;
                  count: Record<Trainer, number>;
                  partyFilter: 'all' | 'down' | 'up' | 'others'; }
```

- Built-in IDs are stable slugs, for example `body:left-shoulder`. Custom IDs
  are random UUIDs. This fixes the original's bug where two custom items with
  the same name overwrote each other.
- Built-in definitions live in code. The saved data stores only each
  built-in's on/off state, keyed by ID, plus the custom items. A future
  version can then change built-ins without breaking anyone's saved data.
- Saved under the `localStorage` key `b2b:v1`. If the stored data won't read,
  fall back to defaults and don't crash.
- Randomness: `crypto.getRandomValues` and a Fisher–Yates shuffle.

## 8. Left to the builder

- Component structure, state management (React state plus a small store or
  context is enough), file layout and naming.
- Exact type sizes, spacing, textures, and the Energy light-blue value
  (around `#5ec8ff`). Check every category colour against `#121110` for
  WCAG AA large-text contrast.
- Fonts: Permanent Marker (logo and headings) and Anton (results), both under
  the Open Font License, self-hosted through `@fontsource`. Inter or the
  system UI font for small labels.
- Background art: the dancer cut out of the splash image. It's at
  `docs/design/assets/` once committed, or can be re-extracted from the
  splash.
- The exact focus interaction ("Only this on").
- **Tests:** Vitest for the randomiser, list rules and storage, including
  every bug in section 10. One Playwright check that a roll renders and fits
  on a 360 × 640 screen.
- CI: a GitHub Actions workflow that tests, builds with base `/back-to-basics/`
  and deploys to Pages.

## 9. Default data (verbatim from the original APK)

Labels are stored exactly as in the original. The display upper-cases them.

**Freestyle**
- Energy: Zero (flow) · 50% · 100%
- Body: Head · Left shoulder · Right shoulder · Chest · LH · RH · Hips · Legs ·
  Upper torso
- Height: High · Normal · B1 · B2 · B3
- Texture: Sharp · Rebound · Stop · Hit drag · Power · Throw · Stick

**Party Moves**
- Down Bounce (28): Pas De Bourre · Rooftop · Bronx · Ron De Jon · Bus stop ·
  Cabbage Patch / Reebok · Roger rabbit · Dougie · Running Man · Steve Martin ·
  Bk bounce · Smurf · Butterfly · Monastery · Robocop · Walk it out ·
  Milly rock · Charleston · Wop · Watergate · Soul Bounce · Naenae · Carlton ·
  Juju on the beat · shmoney · Fila · Humpty Dance · Wu Tang
- Up Bounce (15): Bart simpson · Gucci · Shamrock · Happy feet · Alt stomp ·
  Kriss Kross (rev bk) · Pepper seed · Elf · Bicycle · Clock Step · TLC ·
  Kick and twist · Janet Jackson · Loose Legs · Farmer
- Others (20): 2 Steps · LA Walk · Jacking · Reject · Harlem shake ·
  Party machine · SpongeBob (rev pm) · Washing Machine · Camel Walk ·
  Crab walk · Backpack kid / floss · WOAH · Hit em folk · Stanky legs ·
  Hit the quan · James brown (crab) · Superman · Side Candy · C Walk ·
  Leo walk

## 10. Original bugs this design fixes

1. Built-in Freestyle items could be deleted: the protection list was
   lowercase and didn't match. Fixed by the `builtIn` flag; built-ins can't
   be deleted at all.
2. "James brown (crab)" wasn't protected because of a spelling mismatch.
   Same fix.
3. Two custom items with the same name overwrote each other. Fixed by
   ID-based storage.
4. Asking for more items than were left gave blank results. Fixed by the
   "Not enough items switched on" rule in 6.1.
5. A font that was never loaded (the "Cat" typo). Not carried over.

## 11. Owner to-dos outside the code
- Make the repo public: Settings → General → Change visibility.
- Settings → Pages → Source: **GitHub Actions**.
- Optionally, add the repo description in the About panel.
