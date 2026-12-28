# Planty: design note

Personal, mobile-first, Hebrew RTL PWA for one user with 7 houseplants, a Chihuahua (Mochi) and a cat (Charlie).
Hosted on GitHub Pages. No backend. All data in localStorage, with JSON export/import.

## Stack
React 19 + Vite 8 + Tailwind 4 (`@tailwindcss/vite`) + lucide-react + vite-plugin-pwa (generateSW). Heebo font self-hosted.
Plain JS (JSX). Vitest for logic. `base: './'` so any repo name works; tab navigation uses `location.hash`, so no 404 fallback is needed.

## Ownership
- `src/logic/*.js`, `src/data/*.js`, `src/store.jsx`: pure logic and data (Claude).
- `src/App.jsx`, `src/components/*`, `src/views/*`, `src/index.css`: UI (Gemini).

## Dates
Calendar days are local `YYYY-MM-DD` strings. Arithmetic goes through UTC noon, so DST can't shift a day.
"Today" refreshes on visibilitychange/focus and each minute, so an installed app left open overnight is right in the morning.

## State (`planty.v1`)
```
{ version: 1,
  settings: { seasonMode: 'auto'|'summer'|'winter', cupMl: 200 },
  plants: [{ id, name, latin, nickname, emoji, spotId|null, toxic, isolated, careNote,
    water: { baseDays, winterFactor, potCm, drainage, method: 'top'|'bottom'|'cup' },
    light: { min, max }, humidity: 1..3,
    snoozedUntil: date|null,
    history: [{ id, date, type: 'water'|'treatment'|'note', text }],
    treatment: null | { id, pests[], startDate, totalRounds: 4, intervalDays: 5,
      rounds: [{ completedOn: date|null, checks: {stepId: true} }] } }],
  spots: [{ id, name, light: 1..5, humidity: 1..3, dog: bool, cat: bool, note }],
  trip: null | { from, to } }
```
- `lastWatered` is derived from history (latest water entry), never stored twice. Undo = remove the entry.
- Auto season (Israel): April to October = summer, else winter. Winter interval = round(baseDays * winterFactor).
- The user gave no last-watered dates and (except Syngonium) no rooms: these start as unknown ("לא ידוע"), never invented.
- Treatment start dates were not given either: both sick plants start at round 1 today; editable.

## Watering
- next due = max(lastWatered + interval, snoozedUntil). Never watered = "unknown", sorted first with overdue.
- "עדיין לח" snoozes 2 days: overwatering kills more houseplants than a late watering.
- Amount: pot volume ~ 0.55 * d^3 ml (d = diameter in cm). With drainage 20% of volume; without drainage 10%, and a warning.
  Rounded to 10 ml under 200, else 50. Also shown as cups (cupMl, configurable).
  Method cup (Guzmania): fill the central cup + a light soil watering of 5% of volume. Bottom: stand in 3-4 cm of water for 20-30 min, then drain.

## Vacation (from, to)
For each plant, roll its next due date forward by its interval until it is >= departure (assumes scheduled waterings before leaving happen).
- due >= return: `safe`. Intervals of 5+ days get one day of grace (`waterOnReturn`).
- else if due is within half an interval of departure: `before` (water on departure day), and later dates before return go to `sitter`.
- else (watered recently, soil still wet): not watered at departure; its own due dates go to `sitter`.
- unknown last-watered counts as due at departure, with a "check soil" note.
- A treatment round that falls within the trip is flagged separately.

## Placement
Light 1 shade, 2 medium indirect, 3 bright indirect, 4 a few hours of direct sun, 5 full sun. Score 0-100: light distance outside [min,max] is
dominant, then humidity. A toxic plant in a spot that Mochi or Charlie can reach is flagged and always ranks below pet-safe spots.
Lethal species (lily, sago) are rejected everywhere. Spots shared with an isolated/treated plant are penalized.
Spots start as reachable by both pets (conservative); the user edits. Catalog of common plants for "thinking of buying", plus manual entry.

## Diagnosis
Weighted rules over symptoms plus context (drainage, pets, watering status). Visible pests are conclusive. Output: ranked diagnoses,
immediate steps, pet-safe remedies, and a "start 4 rounds every 5 days" button for treatable pests.
Holes in leaves of a toxic plant add "a pet may have chewed it: call the vet".
Never recommend Confidor/imidacloprid, permethrin/pyrethroids or essential oils. Keep pets away until leaves are dry. Never soap/oil in Guzmania's cup.

## Treatment
Round 1 due = startDate; round n due = previous completedOn + 5. Completing the last round ends the treatment and logs history;
isolation is a separate flag that the user lifts.

## Data safety
- Import: validate and normalize fully before replacing; confirm first; keep the pre-import state in `planty.beforeImport`.
- Corrupt storage: raw text is copied once to `planty.corrupt`; the banner, with a download button, stays until dismissed.
- Every mutation is applied to a fresh read of localStorage, so a stale tab can't overwrite another's entry.
- Failed save (quota/private mode): banner. Other open tabs sync with the `storage` event. `navigator.storage.persist()` requested.

## Tabs (bottom nav)
הצמחים שלי / השקיה (+vacation) / מיקום / אבחון / טיפולים. Settings opens from the header gear.

## Build log (2026-12-28)
| Round | Model | Time | Gemini 5h pool | Conversation |
|---|---|---|---|---|
| Design critique | gemini-4-neon-high | 175 s | ~2% | a0d0e664-a21c-418f-8707-6a3102af6d6b |
| UI build | gemini-4-neon-medium | 344 s | ~4.5% | 28698c14-82b4-4586-8b59-6fb0212de55f |
| UI fix-up (9 items) | gemini-4-neon-medium | 98 s | ~1% | same as the build |
| Date picker saves on pick | gemini-4-neon-medium | 46 s | ~2.5% | same as the build |
| Round dates sheet | gemini-4-neon-medium | 46 s | <1% | same as the build |
| Dialogs in a portal | gemini-4-neon-medium | 39 s | <1% | same as the build |
| Photo design critique | gemini-4-neon-high | 194 s | ~2% | 2ac52947-44f1-4a77-bd80-5efb35868665 |
| Photo UI + wording | gemini-4-neon-medium | 93 s + short fix | ~2% | same as the build |

## Backdated watering
A picked date is saved at once (no save button); each new pick in the same session replaces the last one, an invalid or empty date takes it back.
PlantSheet is keyed by plant id, so an open picker never carries over to another plant.

## Round dates
Rounds 1 to total-1 can be given their real date; earlier empty rounds are filled at the interval. Next due = last completed + 5.
Each change replaces that round's history entry. The last round is only finished with its own button.
Dialogs render in a portal: re-ordering a list would otherwise move an open dialog and drop it from the top layer.
