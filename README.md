# Crowd Control

An Expo / React Native app for one mall — **SM City Batangas**, Batangas City — focused entirely on its **areas**: floors, wings, food court, shops, entertainment and parking. It shows simulated live crowd levels, derives best-time windows, makes simple forecasts, and includes an AI assistant scoped to those areas.

There are no other malls in the app, no accounts, and no backend. The clock is real; the crowd data is a local simulation; the AI is real when an API key is configured.

---

## Quick start

```bash
npm install
npx expo start            # QR code for Expo Go / development build
npx expo start --web      # browser at http://localhost:8081
npm run android           # Android emulator or device
npm run ios               # iOS simulator (macOS only)
```

If an app config or `.env` value changes, restart with `npx expo start --clear` — Expo inlines `EXPO_PUBLIC_*` variables at build time and caches app config from server startup.

---

## Tech stack

| Concern | Choice |
|---|---|
| Framework | Expo SDK 58 (`expo ~58.0.26`), React Native 0.88.1, React 19.3.0 |
| Language | TypeScript (`typescript ^7.0.2`), `strict: false`, `@/*` alias to `src/*` |
| Navigation | Expo Router `~58.0.32` — file-based routes in `src/app`, `(tabs)` group + `area/[id]` stack screen; deep links via `crowdcontrol://` and web paths |
| Charts | `react-native-svg` 15.16.0 — bar and area charts drawn from measured container width |
| Icons | `@expo/vector-icons` 15.x, MaterialIcons glyph set |
| Storage | `@react-native-async-storage/async-storage` 2.2.0 — on-device key/value persistence |
| Fonts | `expo-font` + `@expo-google-fonts` packages: Sora (headings), Instrument Sans (interface), Red Hat Mono (numbers) |
| Layout / platform | `react-native-safe-area-context`, `react-native-screens`, `expo-status-bar`, `react-native-web` for the browser build |
| Build tooling | Metro, `babel-preset-expo`; AGENTS.md in the project root records SDK-specific rules |

Colors, typography, radii and spacing follow `kitacrowd_design_system.md` from the original Stitch designs.

---

## Project structure

```
src/
  app/
    _layout.tsx              Root layout: fonts, AppProvider, Stack
    (tabs)/
      _layout.tsx            Bottom tab bar (Live / Areas / Predictions / Crowd AI)
      index.tsx              Live: overall crowd view + area watchlist
      areas.tsx              All areas grouped by category with filter chips
      predictions.tsx        Dedicated forecast/suggestion page
      assistant.tsx          Chat UI
    area/[id].tsx            Area detail screen (pushed onto the stack)
  components/
    ui.tsx                   Card, Tile, StatusBadge, Pill, Segmented, MetricBox, buttons, Icon
    Header.tsx               Top header, screen wrapper, detail header, category strip
    AreaCard.tsx             Area row with capacity bar and category icon
    Charts.tsx               HourlyBarChart and TrendAreaChart
    PredictionCard.tsx       Forecast cells, derived suggestion, suggested areas
  context/AppContext.tsx     Shared state, clock tick, persistence, sendChat
  data/areas.ts              Mall data, simulation, capacity ceiling, helpers
  data/floors.json           Zone coordinates/stats from the Stitch floor-map design
  data/floorMap.ts           Typed floor data, image mapping, live zone scaling
  assets/floor-ground.png    Ground Floor directory map
  assets/floor-2nd.png       2nd Floor directory map
  services/
    ai.ts                    Real AI API call (OpenAI-compatible) + mode detection
    localAi.ts               Keyword-based fallback answers
  theme/colors.ts            Light/dark tokens, font family names, spacing, radii
assets/                      App icon, adaptive icon, web favicon (from the supplied JPEG)
.env.example                 AI configuration template
```

---

## How the app works

### Screens and navigation

- **Live** — overall capacity badge, estimated visitors, peak/quieter windows, the original Today/Weekend hourly density graph, then busiest/quietest areas and a four-area watchlist.
- **Areas** — 14 areas grouped into Floors, Wings, Food & Dining, Shops, Entertainment and Parking. Category chips filter the list; tapping an area pushes `/area/[id]`.
- **Floor Map** — official Ground Floor / 2nd Floor directory maps with eight tappable zone markers each, placed on the store clusters. Zone crowd levels scale with the mall's current simulated level; each zone shows people now, entry flow, average stay and a short AI tip, with a button to ask Crowd AI about it.
- **Predictions** — dedicated tab with the next-three-hours forecast with trend arrows, derived best-time window, suggested quiet areas, and areas to avoid.
- **Crowd AI** — chat with quick prompts and a saved conversation.
- **Area detail** — live occupancy, peak/best windows, hourly density chart, 6-hour trend chart, per-area alert toggle, and shortcuts to compare areas or ask Crowd AI.

`AppProvider` in the root layout holds shared state, so selecting an area, toggling theme, or sending a chat is reflected on every tab. On launch, a brief animated intro (scaling radar logo, fading title and progress bar) shows for 2 seconds or until tapped, then hands off to the tabs.

### The data model

`src/data/areas.ts` defines the single mall and 14 hand-authored area records. Each record has an id, name, category, location, base capacity, hourly arrays (`hourlyToday`, `hourlyWeekend`, `hourly6h`), peak window and a descriptive note. The static records are the *seed*; what the UI renders is a simulated snapshot derived from them on each clock tick.

### Crowd simulation (no sensors, no ML)

1. `formatManilaTime()` / `manilaHour()` use UTC+8.
2. `DAILY_SHAPE = [16, 24, 40, 46, 36, 44, 52, 60, 62, 50, 36, 26]` describes the mall's crowd curve across its regular hours, **10 AM to 9 PM** (12 hourly points). `shapeAt()` linearly interpolates between hourly points and returns 0 outside opening hours.
3. `simulateAreas()` applies the curve to each area with a weight based on its base capacity (`0.5 + 0.5 × base/91`), clamps the result to 0–70%, and scales the hourly chart arrays to 8–70%. That is where the "lower numbers" come from.
4. The hourly trend (`+N% / hr`) is the next-hour difference of the same curve. The descriptive note is chosen from the resulting level (quiet / moderate / queues building).
5. `bestWindowFrom()` scans each area's hourly array for the lowest consecutive three-hour window and produces the "best time to go" text — it is derived, not hardcoded.
6. `AppContext` recomputes the snapshot every 60 seconds; the header clock refreshes every 20 seconds. `simulatePulse()` averages the areas into the overall figures shown on Live and in the AI prompt.

### The 10,000 ceiling

`MALL_CAPACITY = 10_000` defines what 100% means. Each area has a fixed share of that ceiling in `CAPACITY_100` (Food Court 1,600, Ground Floor 1,350, … Appliance & Tech 50); the shares sum to exactly 10,000. An area's displayed people count is `share × area crowd% ÷ 100`, and the overall "estimated visitors" is their sum. At 100% everywhere the total is exactly 10,000. Since the current daily curve peaks near 62%, ordinary operation stays around 6,200 visitors or fewer.

### Predictions

`PredictionCard` reads the hourly arrays from the current hour (`CURRENT_HOUR_INDEX = 5`, 3 PM) and shows the next three hours with ↑/↓/→ arrows, a best-window label and a short suggestion. It is a projection of the same curve — not a trained model.

### Charts and interaction

Both charts measure their container with `onLayout` and compute coordinates in React Native SVG. Tappable bars use a transparent `Pressable` strip above the plot (one cell per hour), because SVG shapes forward responder props to DOM nodes on web and cause React warnings.

### Theme, fonts and persistence

`src/theme/colors.ts` holds the full light/dark Material token palette. The theme toggle switches tokens and persists; status bar style follows it. Sora, Instrument Sans and Red Hat Mono are bundled locally through `useFonts` — each `useFonts` key is also the exact `fontFamily` string used in styles.

AsyncStorage keys:

| Key | Contents |
|---|---|
| `crowd-control-theme` | `light` / `dark` |
| `crowd-control-area` | last selected area id |
| `crowd-control-alerts` | area ids with an alert toggle enabled (local flag only) |
| `crowd-control-chat` | the single conversation, last 30 messages |
| `crowd-control-users`, `crowd-control-chats` | legacy keys from the removed per-user switcher; old chats are migrated into `crowd-control-chat` on load |

State is only written after hydration completes, so a first render cannot overwrite saved values with defaults.

---

## AI

### Two modes

- **Local mode** — with no key, `generateAreaReply()` in `services/localAi.ts` lowercases the question and matches keywords (`parking`, `food court`, `cinema`, `quiet`, `floor`, `wing`, `best time`, …), returning a templated answer from the area data. The "typing…" indicator is a 500 ms delay. No network calls.
- **Live mode** — with a key, `askCrowdAi()` in `services/ai.ts` calls any OpenAI-compatible `POST /chat/completions` endpoint. The header shows `Live AI`.

### Configuration

Copy `.env.example` to `.env`:

```bash
EXPO_PUBLIC_AI_API_KEY=your-key
EXPO_PUBLIC_AI_BASE_URL=https://openrouter.ai/api/v1
EXPO_PUBLIC_AI_MODEL=openrouter/free
```

Then restart with `npx expo start --clear`. `.env` is gitignored. Without a key the app silently uses local mode. Defaults target OpenRouter's free router (`openrouter/free`, no card, 20 req/min and 50 req/day); Groq and Gemini's OpenAI-compatible endpoint work by changing the URL and model.

### Request flow

1. The user's last 10 conversation turns are sent as `user`/`assistant` messages.
2. A system prompt injects the **current simulated snapshot** of all 14 areas (level, people, trend, peak and best window) and instructs the model to answer only about this mall in 1–3 short sentences.
3. `max_tokens` is 800. The OpenRouter free router rejects a `reasoning` request parameter (HTTP 400), and small token caps can be consumed entirely by reasoning models, so that parameter is omitted and the cap is generous.
4. A 20-second `AbortController` timeout applies. If a free router model returns an empty answer, the request is retried once; after a second empty answer (or any error) the app falls back to the local answer, now computed from the same live area snapshot so it never shows stale hardcoded numbers. Gibberish is handled explicitly: the model is told to say it didn't catch that and ask which area the user means.

Keys in `EXPO_PUBLIC_*` are embedded in the app bundle. That is acceptable for development; for production, proxy the call through a Supabase Edge Function or your own server so the secret never ships to clients. Supabase's free tier would also suit cross-device chat sync (a `messages` table, anonymous auth and row-level security), but no backend is wired up in this project.

---

## BestTime data-source test

A standalone feasibility test lives in `scripts/besttime-test.mjs` (it is not used by the app):

```bash
BESTTIME_API_KEY=pri_... npm run test:besttime
# or put BESTTIME_API_KEY=... in .env.local (gitignored) and run npm run test:besttime
```

It fetches the weekly forecast for SM City Batangas, prints each day's peak/quiet hours and hourly 0–100 busyness, then compares a weekday with the app's synthetic `DAILY_SHAPE` on the same 10–70 scale. Pass `"venue name" "address"` as arguments to look up another venue. Refreshing a known venue by ID costs 1 BestTime credit; creating a new venue forecast costs 2.

Test result: BestTime has a real forecast for SM City Batangas (Asia/Manila, shopping centre, ~4.2 rating, 60–240 min dwell). Sunday peaks at 100 and Saturday at 87, while weekdays peak around 69–74; quiet hours are 10:00–11:00 and 21:00. It returns relative busyness for the whole venue, **not** absolute visitor counts or per-area/floor data, so it cannot directly replace the app's 14-area simulation or the 10,000-visitor ceiling. It could be used as a backend-side source for a mall-wide curve with the local simulation as fallback.

## Deployment

The project is linked to EAS as `@ncosnl/crowdcontrol-ite` (project ID `c0fab833-585f-4aeb-b784-d1e98a59448d`). Android package: `com.ncosnl.crowdcontrol`.

- Preview APK build: https://expo.dev/accounts/ncosnl/projects/crowdcontrol-ite/builds/2d2964ad-60e6-4610-a65b-3660c1518d40
- Direct APK download: https://expo.dev/artifacts/eas/VAQ7RuWb32AFZ5ZaschbRGuADTIgDUAeskeafiwHB5Q.apk
- Local copy: `builds/CrowdControl-preview.apk` (gitignored)
- Published OTA update: branch `preview`, runtime version `1.0.0`, update group `ac104de3-272a-4cfe-b69d-d1c5ae65cbff`

On this Windows setup, the EAS CLI's Git-based upload fails, so builds are run with `EAS_NO_VCS=1`. The OpenRouter key is stored as an EAS project environment variable named `EXPO_PUBLIC_AI_API_KEY` in the `preview` environment.

To rebuild or publish again:

```bash
EAS_NO_VCS=1 eas build --platform android --profile preview --non-interactive --wait
EAS_NO_VCS=1 eas update --channel preview --environment preview --message "Describe changes" --non-interactive
```

## Verification

```bash
npx tsc --noEmit                  # typecheck
npx expo export --platform web    # bundle + asset check
npx expo start --web --port 8081  # browser QA
```

Browser QA covered: tab navigation, category filtering, chart bar taps, Today/Weekend switching, area detail navigation, alert toggles, theme toggle, chat persistence across reload, and a live OpenRouter request returning HTTP 200 with a model-generated answer using current area numbers.

---

## Limitations and customization

- Crowd levels, forecasts and "best times" are deterministic simulations. The alert toggle only stores a local flag — it does not send notifications.
- There is one saved conversation per device, not per user.
- To change the simulation: edit `DAILY_SHAPE` and the scaling in `simulateAreas()` in `src/data/areas.ts`. To change the 10,000 ceiling, edit `MALL_CAPACITY` and the `CAPACITY_100` shares (keep them summing to the ceiling). To change the AI provider or model, edit `.env`.
