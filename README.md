# FitStreak — IAIB 2026 contest copy

Browser-based activity tracker for students. No login, no account, no server: every entry stays
in the browser.

This repository is the **contest copy** of the FitStreak prototype, submitted for the Ignite AI
Buildathon (IAIB) 2026 screening round, Health and Fitness problem statement. Same screens and same visual
design as the prototype, with one product rule changed:

> **Esports sessions are tracked but are not physical activity.** They never count towards active
> minutes, active days, goal progress, streaks, personal bests or either alert. They stay visible
> in the history list (marked "Tracked · not counted") and in the chart, in their own section
> under the physical activities.

## The six required features

- **F1 Add an entry** — date, category, activity, minutes, energy after. Blank fields, zero or
  negative minutes and future dates are rejected with a specific message.
- **F2 Saved history** — written to `localStorage`, newest first, survives refresh and restart.
- **F3 Edit and delete** — any record; totals, ring, bar, chart, streak and alerts recalculate.
- **F4 Filter and search** — free text, category chips, date range, clear-filters, empty state.
- **F5 Goal and dashboard** — editable weekly goal, total active minutes for the last 7 days,
  active days, minutes by activity, progress ring and progress bar.
- **F6 Smart alerts** — `No activity logged for 3 days. Time to move!` and
  `You're 120 minutes short of this week's goal.`, both computed from the entries.

## Screenshots

Laptop dashboard, 1440 px wide. Sample week: 180 of 300 minutes, 4 of 7 active days, both required
alerts on screen.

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
required alerts are on screen from the first load. The laptop and phone layouts open with this
same sample week.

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

63 checks: the six features, both exact alert strings, persistence, and the regression that
adding an esports entry never changes the physical total, active days, goal progress or either
alert. Writes `tests/contest-report.md`.

## What is in this copy, and what is not

Included: the dashboard, the phone layout, the tutorial, the four legal pages, the esports
directory, the traditional/global activity picker and the activity customization screen.

Not included: the admin console and the pricing screen. Neither is required by the brief, and
both imply things this build does not do (real authentication, published store builds, payments).

## Tools and AI help

- Design: Google Stitch export supplied by the author (the "Crisp Track" design system and logo).
- Built with help from Instinct, an AI assistant (port, code review, tests).
- Tailwind CSS 3.4 with the forms plugin, compiled to `assets/app.css`.
- Bricolage Grotesque, Manrope, Spline Sans Mono (SIL OFL) and Material Symbols (Apache 2.0),
  embedded locally. No network requests at runtime.
- Plain JavaScript. No framework, no bundler.
- Tests: Node.js driving headless Chrome over the DevTools Protocol.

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
