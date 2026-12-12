# Dungeon Master

Dungeon Master is a local web application for preparing and running tabletop RPG sessions. The Campaigns page lets you create campaigns, organize chapters, and edit session notes, dates, party size, and campaign details.

The Home page provides an overview of the application and quick links to the two main workspaces. The application uses a modern fantasy visual style with parchment-inspired surfaces, arcane purple and gold accents, and responsive layouts for smaller screens.

## Requirements

- Java 21 or newer
- Node.js and npm

The backend is a Spring Boot application and the frontend is a React/Vite application.

## First-time setup

From the repository root:

```powershell
cd frontend
npm install
Copy-Item .env.example .env.local
```

The `.env.local` file is ignored by Git. It contains the local backend URL used by the frontend:

```text
VITE_CAMPAIGN_API_URL=http://localhost:8080/api/campaign-data
```

Do not commit `.env.local` if it contains machine-specific or private configuration.

## Starting the application

The easiest option on Windows is to double-click:

```text
start-dungeon-master.bat
```

The script opens two terminal windows, waits for the backend to become available, and then starts the frontend.

The application is available at:

- Frontend: http://localhost:5173
- Backend: http://localhost:8080

Keep both terminal windows open while using the application.

### Starting services manually

Backend:

```powershell
cd backend
.\mvnw.cmd spring-boot:run
```

Frontend, in a second terminal:

```powershell
cd frontend
npm run dev
```

## Campaign data

Real campaign data is stored locally in:

```text
backend/data/campaigns.json
```

This directory is ignored by Git, so campaign names, chapters, and private session notes are not committed to GitHub. The backend exposes the file through:

```text
GET  /api/campaign-data    Load campaigns
POST /api/campaign-data    Save campaigns
```

The Campaigns page loads the JSON file when the backend starts and saves changes back to it as you edit. New campaigns, renamed campaigns, chapter edits, deleted chapters, notes, session dates, and party size are all stored in this file.

Chapter notes support lightweight Markdown formatting. Use the notes toolbar for level-one and level-two headings, bold text, and starter tables. The `Write` and `Preview` controls let you switch between editing the Markdown text and viewing the formatted result. Notes remain stored as plain text in `campaigns.json`.

`frontend/src/data/campaignData.ts` contains only the TypeScript types and safe starter data used when no local campaign file exists. It should not contain real campaign notes or other private content.

If `backend/data/campaigns.json` is deleted, the application starts with the safe starter campaign. The next save creates the local campaign file again.

## Encounter workspace

The Encounter page is used to prepare and run the current fight. Search for a creature to add it to initiative, then edit initiative, hit points, armor class, and the encounter name directly in the turn order. Use the Details button to view the creature's full stat block.

The current fight is automatically kept in the browser's session storage while the tab/session is open. This preserves the combatants, hit points, turn, round, and encounter status when navigating to another part of the application. It is not stored in `localStorage`, `campaigns.json`, or the backend. Closing the browser session removes this temporary progress.

The tactical battle map supports both movement modes:

- `Snap to grid` displays a square grid and moves tokens from square to square. Use the single `Grid detail` value to choose how many squares are shown across and down the map.
- `Free placement` hides the grid and lets tokens move freely across the map. Token size can be adjusted in this mode.

Default terrain maps are loaded automatically from `frontend/src/assets/maps`. To add shared maps, place PNG, JPG, JPEG, or WebP files in that folder. The filename becomes the map label, so `castle-courtyard.png` appears as `Castle Courtyard` in the selector. These files are bundled with the frontend and should be committed when they are intended to be available to everyone using the repository.

Use `Custom image` to place a local battle-map image behind the tokens without adding it to the repository. Horizontal, vertical, and square images are supported. The map keeps the image's aspect ratio; when the square grid is enabled, the complete image remains visible inside the square map area instead of being cropped. Token positions, grid settings, token size, and the map image are retained in the current session.

Hovering over a token shows its name, AC, and HP, with a quick HP editor and a link to the full details popup. Tokens use the creature image when one is available and otherwise show a name abbreviation. Combatants at 0 HP are greyed out, remain visible on both maps, and are skipped during turn navigation.

Use `Save` to download the encounter as `combatants.json`, and `Load` to restore it later. Loaded encounters retain their combat values, map configuration, image, and token positions. Older encounter files without image data are matched to the D&D 5e API by monster index or name so their images can be restored when possible.

### Player view

Click `Player View` on the Encounter page to open a clean, read-only view of the battle map at `/player`. It is designed for a second monitor or TV and hides the initiative controls, monster details, and DM notes. The player window stays synchronized with the DM window through the browser's `BroadcastChannel` API and same-origin messaging, so token movement, turns, HP changes, and map changes appear automatically. Maps display without a color tint, and defeated tokens remain visible but are greyed out.

Fog of war is optional and affects only the Player View; the DM always sees the complete map. Enable it from the battle-map controls, then use `Reveal all`, `Hide all`, or `Reveal areas`. While active, the button changes to `Stop revealing`. Reveal mode acts like an eraser: drag across the map to reveal circular areas, independent of the grid. Adjust the brush diameter as a percentage of the map. This also works when free placement is active. Unrevealed areas are fully opaque, hiding both the map and tokens. Fog settings are retained in the active encounter and downloaded encounter files.

## Using the application

From the navigation bar:

- `Home` explains the application and links to the main workspaces.
- `Campaigns` is the campaign journal. Create or select a campaign, add chapters, and maintain session notes and planning details.
- `Encounter` is the initiative table. Add creatures from the D&D 5e monster library, track combat, and save or load encounter files.

The application is designed to keep preparation and play separate but connected: campaign notes are persisted by the local backend, while the active encounter remains available during the current browser session.

## Keeping campaign data private

Before committing, check that these files are not staged:

```powershell
git status --ignored
```

The following local files are intentionally ignored:

- `backend/data/campaigns.json`
- `frontend/.env.local`

The backend is bound to `127.0.0.1`, so the campaign endpoint is intended for local use only. Do not expose it publicly without adding authentication and request validation.

## Troubleshooting

### `ERR_CONNECTION_REFUSED`

The backend is not running or is still starting. Start it with the batch file or `.\mvnw.cmd spring-boot:run` and wait for Spring Boot to finish starting.

### `405 Method Not Allowed`

Restart the backend after pulling changes. The current backend must contain both `GET` and `POST` mappings for `/api/campaign-data`.

### Campaigns are missing

Confirm that the backend is running and that `backend/data/campaigns.json` exists. If it does not exist, the app will use the safe starter data and recreate the file after the first save.

## Useful commands

Frontend checks:

```powershell
cd frontend
npm run build
npm run lint
```

Backend tests:

```powershell
cd backend
.\mvnw.cmd test
```
