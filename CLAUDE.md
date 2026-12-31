# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Manzel is a web-based building management system for residential properties, handling payments and expenses. It's a zero-dependency single-page application using vanilla HTML/CSS/JavaScript with data sourced from Google Sheets.

## Development Commands

```bash
# Start local development server
python3 -m http.server 8000

# Alternative
npx http-server
```

Then open `http://localhost:8000` in your browser.

**No build step, no linting.** Direct file editing and browser refresh.

```bash
# Unit tests for the pure data modules (Node 22 built-in runner, no dependencies)
node --test tests/*.test.js
```

## Architecture

### Data Flow
```
User Action → Page Module → SheetsAPI → Google Sheets
                  ↓
            DOM Manipulation
                  ↓
            I18n Translation
```

### Module Pattern
All JavaScript modules use IIFE (Immediately Invoked Function Expression) for encapsulation:
```javascript
const ModuleName = (function() {
  // Private variables/functions
  return { /* Public API */ };
})();
```

### Key Modules
- **SheetsAPI** (`js/api.js`) - Google Sheets integration with 5-minute session cache
- **I18n** (`js/i18n.js`) - Internationalization (5 languages: Hebrew, English, Arabic, Russian, Ukrainian)
- **App** (`js/app.js`) - Main dashboard page logic
- **ResidentPage** (`js/resident.js`) - Resident detail view
- **Facade** (`js/facade.js`) - Pure geometry of the building's side view: where each apartment, window and balcony sits, in metres (Node-testable)
- **FacadeScene** (`js/facade-scene.js`) - Draws the building and its surroundings as SVG strings (Node-testable)
- **BuildingView** (`js/building-view.js`) - Puts the drawing on the page with one button per apartment and handles picking
- **ExpensePage** (`js/expense.js`) - Expense detail view
- **Projects** (`js/projects.js`) - Pure parsing/status logic for building projects (Node-testable; shared by all pages)
- **ProjectPage** (`js/project.js`) - Project detail view
- **Debt** (`js/debt.js`) - Pure monthly-debt logic: `summarize()` returns an apartment's total debt, the split by year, and what previous residents owe (Node-testable; shared by all pages)
- **Expenses** (`js/expenses.js`) - Pure grouping of expenses by month (date parsed from the notes column)
- **AdminAPI** (`js/admin-api.js`) - Client for the Apps Script web app (login with PIN, write actions)
- **AdminPage** (`js/admin.js`) - Admin page: monthly payments, project payments, expenses

### Pages
- `index.html` - Main dashboard: clickable side view of the building, fund, open projects, this year's payments per apartment, expenses, door code, and finished projects (one line each at the bottom)
- `resident.html` - Individual resident payment history
- `expense.html` - Expense details
- `payment.html` - Payment methods and options (BIT, Paybox, cash)
- `project.html?id=<project id>` - Building project: collected vs. goal and per-apartment payments
- `admin/index.html` - PIN-protected admin page (opened from the footer "~" button or `/admin`)

### Writing to the sheet (admin)
- The site itself is read-only. Writes go through a Google Apps Script web app bound to the spreadsheet: `apps-script/Code.gs` (doPost) + `apps-script/Logic.gs` (pure, Node-tested). See `apps-script/README.md` for deploy steps.
- The PIN lives only in the script's Script Property `ADMIN_PIN` - **never put it in this repo** (the repo is public).
- 5 wrong PINs lock the endpoint (10 min, doubling, max 24 h). Delete Script Property `ADMIN_LOCK` to unlock by hand.
- After changing `apps-script/*.gs`, paste into the Apps Script editor and use Deploy → Manage deployments → Edit → New version so the `/exec` URL stays the same.
- `total!A2` is `=SUM(Payments!B1:J)+SUM(Expence!B2:B)` (open-ended ranges so new rows count; starts at row 1 because each new year is inserted at the top, and a range starting at row 2 would slide down and miss it).
- Expense receipts picked on the admin page (photo/PDF; photos shrunk to 2000px JPEG in the browser) are uploaded by the script to the Drive folder "Manzel receipts" (anyone-with-link can view); the link goes into the receipt column.

## Data Source

Google Sheets API via Google Visualization API. The site reads these sheets:
- `Payments` - Resident payment records by month/year
- `total` - Total maintenance fund amount
- `Expence` - Building expenses (note: typo is intentional, matches source)
- `building` - Floor/apartment layout
- `Residents` - Apartment details: apartment number, family name, first name, property owner, phone
- `Projects` - One row per building project: `id | name | description | per_apartment | total_cost | due_date | status` (`open`/`done`)
- `ProjectPayments` - One row per payment: `project_id | apartment | amount | date | method` (`cash`/`bit`/`paybox`, empty = cash; split payments add up)
- `ProjectExpenses` - Money paid out of a project's pot (e.g. the contractor): `project_id | amount | date | description | receipt`. The site shows paid out and balance (collected − paid out).
- `MoveOuts` (optional) - One row per resident who left: `apartment | name | moved_out | owes_from`. `moved_out` is any date in their **last** month; `owes_from` (optional) any date in the **first** month they owe (empty = from the previous move-out, or from the start). Unpaid months in that range are theirs; every other unpaid month is the current resident's. Shown as "previous resident owes" on the dashboard and resident page.

The spreadsheet is also connected to a Glide app - never modify existing tabs.

**Debt rule:** an unpaid month counts as debt from the following month and stays until it's paid, whatever year it's from. An amount of 0 is the yearly discount and counts as paid. Rows for a future year are ignored until that year starts.

**New year checklist:** insert 12 rows at the top of `Payments` (below the header) with the new `year`, the same month cells as the year before and empty amounts. Nothing else is needed; the site and the admin page pick the year up by themselves. 2027 is already in.

**gviz gotcha:** requesting a tab that doesn't exist silently returns the *first* tab (`Payments`). Optional tabs are loaded with `fetchOptionalSheet` and validated with `Projects.hasHeaders`, so a missing tab yields empty data instead of garbage.

Project money is separate from the maintenance fund: it never affects the total, expenses, or monthly debt.

## Key Conventions

### Internationalization
- Use `data-i18n` attributes for translatable text
- Translations defined in `js/i18n.js` for all 5 languages
- RTL support for Hebrew and Arabic via CSS direction properties

### Building side view
- Measured from the building permit drawing (garmoshka). The PDF has personal details, so **never add it to this repo** (the repo is public).
- The drawing has floor plans only, so window heights are assumed. It confirms where apartment 1 is; which side the even numbers are on is an assumption - swap `SIDES` in `js/facade.js` if it's wrong.
- Clicking the basement (lowest floor, left) shows the door code across the whole picture. The code itself is written once, in the `lock-code-card__code` element of `index.html`.
- Lit window = something recorded for this month; red sign = open debt. Never light anything else (the wings next door stay dark).
- Colours are `--facade-*` variables, set three times in `css/styles.css` (light, dark, automatic dark); a test checks none is missing. `--facade-night` (0 or 1) switches clouds, stars and glows.
- Trees, shutters, laundry, water tanks, air conditioners and the terrace are decoration, not from the drawing.

### CSS
- Font: Rubik, self-hosted in `assets/fonts` (covers all five languages)
- Text on a coloured background uses `--color-on-accent`, because the accents are light in dark mode
- CSS Variables for theming
- BEM-like naming (`.floor__apartments`, `.payment-box--paid`)
- Mobile-first responsive design
- Use `margin-inline-start`/`end` for RTL compatibility
- `.hidden` utility class for visibility toggling

### Number/Currency Formatting
- Uses `Intl.NumberFormat` with Hebrew locale
- Currency: Israeli Shekel (₪)

### Caching
- Session storage with 5-minute TTL
- Cache key: `manzel_data_v8` (bump when the cached data shape changes)
- Force refresh available via `SheetsAPI.fetchAllData(true)`

### Theming
- Light/Dark/Auto theme support via `data-theme` attribute on `<html>`
- Theme preference stored in `localStorage` (`manzel_theme`)
- Auto mode respects system preference via `prefers-color-scheme`
- Theme toggle component in footer with dropdown menu

### UI Components
- **Language Switcher** - Dropdown in header row with flag-style button and listbox menu
- **Theme Toggle** - Footer component for light/dark/auto theme selection
- Both use ARIA attributes (`aria-haspopup`, `aria-expanded`, `role="listbox"`)

### Accessibility
- ARIA roles on interactive elements
- `tabindex="0"` and keyboard handlers for custom clickable elements
- Language and theme dropdowns with proper listbox semantics

### Admin Mode
- Turned on by logging in with the PIN (footer "~" button → admin page). `AdminAPI.isLoggedIn()` = `localStorage.manzel_admin === 'true'` plus the PIN in `sessionStorage` for this session.
- Shows action buttons on resident page when debt exists:
  - Copy debt message (localized, includes unpaid months and link)
  - Send via WhatsApp (uses phone from Residents sheet)
  - Buttons also appear when the apartment owes money for a project; each project due is its own message line
