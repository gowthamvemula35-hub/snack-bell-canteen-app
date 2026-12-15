# SNACK BELL — Campus Smart Canteen

React 18 + Vite + Tailwind CSS project, converted from the single-file `snack_bell_complete_standalone_website.html`.
All features are unchanged: student login with roll-number validation, menu, cart, UPI QR payment, 3-digit pickup tokens,
live order tracker, digital receipts, admin token validator, menu manager, sales analytics, the draggable "Snacksy" AI
assistant and the Dev Tools panel. No backend is required: data lives in the browser's `localStorage` (`snackbell_*` keys).

## Run

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # production build in dist/
npm run preview    # serve the production build
```

Requires Node.js 18+.

## Demo logins

- **Admin:** User ID `ADMIN01`, password `12345678`
- **Student:** a valid ACE Engineering College roll number such as `23AG1A0501` (format `YYAG1ABBSS`).
  The first-time password is the roll number itself; the app prompts for a change.

Credentials and the `ADMIN01` account are defined in `src/config/constants.js`.

## Structure

```
index.html              Vite entry (fonts, root div)
src/
  main.jsx              React bootstrap
  App.jsx               Session, routing between student/admin views, cart + order state
  index.css             Tailwind layers + custom animations
  config/constants.js   Storage keys, admin ID, UPI apps, photo presets
  data/initialMenu.js   Seed menu
  utils/                storage, roll-number validation (aceec), image compression, order helpers, AI engine
  components/
    icons.jsx           Inline SVG icons
    common/             QR code, shimmer image, veg/non-veg marker
    auth/               Login/registration, change-password modal
    student/            Menu, cart drawer, UPI payment, orders, tracker, receipt
    admin/              Dashboard, token validator, menu manager, sales analytics
    assistant/          Draggable Snacksy chatbot
    dev/                Dev tools modal
```

## Going to production

Passwords and orders are stored client-side only, which is fine for a demo. For real use, replace `readStorage` /
`writeStorage` in `src/utils/storage.js` with API calls to a backend (users, menu, orders tables) and hash passwords server-side.
