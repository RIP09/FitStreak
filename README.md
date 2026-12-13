# FitStreak — IAIB 2026 contest copy

Browser-based activity tracker for students. No login, no account, no server: every entry stays
in the browser.

This repository is the **contest copy** of the FitStreak prototype, submitted for the Ignite AI
Buildathon (IAIB) 2026 screening round, Health and Fitness problem statement.

> **Esports sessions are tracked but are not physical activity.** They never count towards active
> minutes, active days, goal progress, streaks, personal bests or either alert. They stay visible
> in the history list (marked "Tracked · not counted"), in the chart, and in their own esports
> panel, which measures esports minutes, sessions, top title and last session on their own.

## The six required features

- **F1 Add an entry** — date, category, activity, minutes, energy after. Blank fields, zero or
  negative minutes and future dates are rejected with a specific message. A custom activity title
  works too.
- **F2 Saved history** — written to `localStorage`, newest first, survives refresh and restart.
- **F3 Edit and delete** — any record, on both the laptop dashboard and the phone layout. Totals,
  ring, bar, chart, streak and alerts recalculate.
- **F4 Filter and search** — free text, category chips, date range, clear-filters, empty state.
- **F5 Goal and dashboard** — editable weekly goal, total active minutes for the last 7 days,
  active days, minutes by activity, progress ring and progress bar.
- **F6 Smart alerts** — `No activity logged for 3 days. Time to move!` and
  `You're 120 minutes short of this week's goal.`, both computed from the entries.

## Start state: empty, with demo data on request

The log starts **empty**. A first-time student (or an organiser) sees `0 / 300 min`, `0 / 7`
active days and an empty-state card with two buttons: *Log my first activity* and *Load demo
data*. Nothing is pre-filled, so every number on screen is the student's own.

**Demo data is one click**, from the empty state, the homepage, or the menu. It loads a sample
week of six sessions (180 of 300 minutes, 4 of 7 active days, one esports session) and raises a
banner saying demo data is loaded, with a *Clear demo data* button. The app stores a demo flag, so
demo and real data are never confused.

Links that do the same thing from anywhere: `?demo=1` loads the sample week, `?reset=1` empties
the log, `?backup=1` opens the export dialog.

## Homepage, section menu, logo

`index.html` is a real homepage: what the app does, how esports works, and a choice between the
demo week and a fresh log. The FitStreak logo on every page links back to it. A **Menu** button in
every header opens a dropdown with Home, Dashboard, Esports log & titles, Global activities,
Customize activities, Guide & legal, plus Load demo data, Backup & export and Clear all my data.
On phone widths the menu takes the place of the tutorial shortcut, so the header never overflows.

## Screenshots

Laptop dashboard with the demo week loaded: 180 of 300 minutes, 4 of 7 active days, both alerts.

![Desktop dashboard](docs/screenshots/desktop-dashboard.png)

Phone layout, 390 px wide, same data and the same two alerts.

![Phone layout](docs/screenshots/phone-layout.png)

The esports directory and the activity picker, which feed the same activity log.

![Esports directory](docs/screenshots/esports-directory.png)

![Activity discovery](docs/screenshots/activity-discovery.png)

## Sample data

Fictional, and physical by design: Cycling 45, Sports 45, Walking 35, Yoga 30, Running 25 across
four of the last seven days (180 minutes), plus one Esports session (BGMI, 30 minutes) that is
tracked but excluded. That is why the dashboard reads 180 / 300 min, 4 / 7 days, and both
required alerts are on screen once the demo is loaded.

## Run it

Open `index.html`. Phones get the mobile layout, larger screens the dashboard; both share the
same browser storage.

Some browsers restrict storage on `file://`, so for a real demo serve the folder:

```bash
python3 -m http.server 8080     # then open http://127.0.0.1:8080/
```

## Test it

```bash
node tests/contest.mjs
```

164 checks: the six features on real and demo data, both exact alert strings, persistence, the
empty-first start, the esports regression (an esports entry never moves a physical metric, an
alert or a streak), phone edit/delete/custom-entry parity, the homepage, the section menu, and
that every screen loads clean at 1440 px and 390 px with no horizontal overflow. Writes
`tests/contest-report.md`.

## What is in this copy, and what is not

Included: the homepage, the laptop dashboard, the phone layout, the tutorial, the four legal
pages, the esports directory, the traditional/global activity picker and the activity
customization screen.

Not included: the pricing screen. It implies things this build does not do (published store
builds, payments).

## Tools and AI help

- Design: Google Stitch export supplied by the author (the "Crisp Track" design system and logo).
- Built with help from Instinct, an AI assistant (port, code review, tests).
- Tailwind CSS 3.4 with the forms plugin, compiled to `assets/app.css`. The hand-written section
  at the end of that file carries the homepage, menu, demo and esports styling.
- Bricolage Grotesque, Manrope, Spline Sans Mono (SIL OFL) and Material Symbols (Apache 2.0),
  embedded locally. No network requests at runtime.
- Plain JavaScript. No framework, no bundler, no API keys, no external AI calls.

## Licence and permitted use

This repository is public so the IAIB organisers can inspect and run it. The notice is in
`NOTICE.md`:

> Copyright © 2026 Deepanshu Murmu. All rights reserved for the original FitStreak material. The
> IAIB organizers may inspect and run the project for judging. No additional permission to reuse,
> redistribute, or sell the original material is granted. GitHub's terms and third-party licenses
> still apply.

Third-party components (Tailwind CSS, the three fonts, Material Symbols) stay under their own
licences, with the full texts and attributions in `THIRD-PARTY-NOTICES.md` and
`third-party/LICENSES/`. A public repository on GitHub can still be viewed and forked by other
GitHub users, and the notice does not change that.
