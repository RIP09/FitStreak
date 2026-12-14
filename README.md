# FitStreak — IAIB 2026 contest copy

Browser-based activity tracker for students. No login and no account: activity entries are saved
in the browser and stay there. Two things reach a server, and each says so in its own section. The
optional daily reminder is off by default: if you turn it on, a small server function keeps only
your browser's push subscription, the evening delivery window and a short-lived date marker that
prevents a second send, never activity data, and turning the reminder off deletes that registration.
The Contact the owner chat only does anything once you write a message: it keeps your thread, the
messages and the times you sent them so the owner can answer, and deleting the thread removes them.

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

## Why esports is in a fitness app (Hindi note and FAQ)

`notes/EsportsNote.html` is a ruled-notebook page in Hindi that argues, with sources, why esports
belongs in a fitness tracker: the Government of India gazette of 23 December 2022 that recognised
e-Sports as part of multi-sports events, esports as an official medal event at the 2023 Asian Games
(OCA), the IESF's member nations, and the national bodies in Korea, Japan and India, plus WHO
physical-activity figures and a 2023 peer-reviewed study of esports players. Every claim carries a
live link, and the page states the current Olympic position honestly: the IOC and the Saudi Olympic
committee ended their Olympic Esports Games cooperation on 30 October 2025.

`notes/FAQ.html` answers the common questions in Hindi, including why esports minutes are tracked
but never counted towards the physical goal. Both pages are in the menu under **Notes & FAQ**, and a
short pop-up summarising the argument opens when the app is entered (once per browser session, and
dismissible with one button, so it informs without trapping anyone).

## Tutorials and storage notice

`tutorials/Tutorials.html` is an in-app Tutorials section: six short walkthroughs with spoken
narration, on-screen captions (a WebVTT track per clip plus a timestamped transcript) and a
playlist, all served from this repository. Every clip is recorded from this build. A storage notice
appears once on every page, says exactly what is stored (entries in this browser's local storage,
no cookies, no trackers) and remembers the answer. The optional reminder and the Contact the owner
chat are the two server-side pieces in the app, and each is described in its own section below.

## Preloader and motion

Every page opens with a short branded preloader (dark stage, centred logo, thin progress line) that
clears itself in about half a second, and internal navigation shows the same stage so page changes
feel deliberate. Reduced-motion devices get a brief static version instead of the animation. It is
timed so it never becomes a delay, and it does not touch the scroll reveal or the tutorial player.

## Clean URLs

`vercel.json` sets `cleanUrls`, so the live site is served without `.html`: `/fitstreak-desktop/FitStreakDashboard`,
`/admin/AdminConsole`, and so on. Old `.html` links redirect.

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
node tests/chat.mjs        # owner-chat API, against a stand-in Redis
```

Rebuild the tutorial clips from the current UI (needs Python with `gtts`, Chrome, Node.js 22+, and FFmpeg/FFprobe on PATH):

```bash
python3 tests/narrate.py          # narration, captions and the player manifest
node tests/record-tutorials.mjs   # records the current checkout and adds the narration
```

Set `TUTORIAL_BASE_URL` to a deployed FitStreak origin to capture that build instead. The recorder uses isolated browser profiles and sample sessions. Run `node tests/tutorials.mjs` to check the tours, quick start and tutorial player.

254 checks: the six features on real and demo data, both exact alert strings, persistence, the
empty-first start, the esports regression (an esports entry never moves a physical metric, an
alert or a streak), phone edit/delete/custom-entry parity, the homepage, the section menu, and
that every screen loads clean at 1440 px and 390 px with no horizontal overflow, plus the
welcome sheet, guided tour, easy mode, language switch, coach plan, weekly report, automation
panel and the admin console. Writes `tests/contest-report.md`.

## Every generation, not just one

- **Easy mode** (menu → Easy mode): larger type across the app, taller buttons, no reveal
  animations, and a plain-language summary card at the top of the dashboard that says the week's
  minutes, active days and what is left, with two buttons: *Add my activity* and *Show me how*.
- **Language switch** (menu → Language): English or हिंदी for navigation, headings, alerts, form
  labels and guidance. Activity names and the 100+ activity catalogue stay in English.
- **First run**: a welcome sheet explains the app in three lines and offers the tour, with both
  switches right there.
- **Guided tour**: five steps on the dashboard and phone layout (goal ring, add button, history,
  esports panel, menu) and two on the homepage, with Next / Back / Skip and a step counter.
- **Help sheet** (menu → Help & how it works): the same guidance, replayable any time.

## Coach, automations and what "AI" means here

The coach is a **rule-based engine that runs in the browser**, not a language model. It reads the
live week (minutes, active days, streak, top activity, energy ratings, exam mode), computes the gap
to the goal and produces a concrete plan: a main session, a short-on-time alternative and a
streak-restart option, each with a one-tap *Log it*. A weekly report (Markdown, copyable and
downloadable) is generated from the same data. There is no API key, no external model and no
network request: the coach is a rule engine over the person's own numbers, which is also why it
never invents a number it cannot compute. The automation panel lists what runs on every render:
auto-save, smart alerts, goal tracking, demo guard, exam-week protection, plan refresh and the
backup reminder.

## Admin console (separate tool, not part of the submitted entry)

The console is not linked from the app, not in the menu, not on the homepage and not in the guide:
the FitStreak entry never routes to it. It is reachable only by its own URL,
`/admin/AdminConsole`. It stays in this repository because the live deployment is built from it, so
deleting the folder would break that URL; it is a separate folder with its own page and script, and
nothing in the contest entry imports it.

`admin/AdminConsole.html` administers the dataset in this browser: overview with dataset health
checks and one-click repairs, a records table with search, filters, inline minute edits, delete,
bulk delete and add, settings (weekly goal, exam-week mode, full reset), import and export
(JSON/CSV download, validated import with a preview before anything is written), an audit log of
admin actions, and a scope page stating what an admin can and cannot do without a backend.

## What is in this copy, and what is not

Included: the homepage, the laptop dashboard, the phone layout, the tutorial, the four legal
pages, the esports directory, the traditional/global activity picker, the activity customization
screen and the Contact the owner chat (with its separate owner app, `owner/OwnerChat.html`).

Not included: the pricing screen. It implies things this build does not do (published store
builds, payments).

## Tools, AI and services used

The IAIB rules require every tool, AI system and library to be declared, so this is the complete
list for this build. Nothing here is used at runtime except the compiled CSS, the embedded fonts,
the bundled audio and the app's own JavaScript.

| Tool or service | What it did here | Where it lives |
| --- | --- | --- |
| **Instinct (AI agent)** | Built this copy: ported the design to HTML/CSS, wrote all of the JavaScript, the 225-check test suite, the esports rule, the demo-data flow, the seven-language layer, the admin console, the tutorial clips and the preloader. Fixed the bugs found during testing. Every change was reviewed by the author before publishing. | Whole repository |
| **Google Stitch** | Design source. The "Crisp Track" design system, the screens and the logo were exported by the author from Stitch and ported by hand. | `assets/logo.png`, layout and tokens in `assets/app.css` |
| **Tailwind CSS 3.4** with the forms plugin | Utility CSS, compiled once at build time. No Tailwind script or CDN is loaded at runtime. | `assets/app.css` |
| **Bricolage Grotesque, Manrope, Spline Sans Mono** (SIL OFL 1.1) | Typefaces, embedded as data URIs so nothing is fetched from the network. | `assets/fonts.css` |
| **Plain JavaScript (ES2017)** | The browser app. No framework, bundler or third-party browser script. | `js/*.js` |
| **Node.js 22** | Runs the test suite and the local static server used while testing. | `tests/` |
| **Google Chrome, headless, over the Chrome DevTools Protocol** | Drives the 225 automated checks, and recorded every tutorial clip frame by frame. | `tests/cdp.mjs`, `tests/record-tutorials.mjs` |
| **Python 3** | Build scripts: narration, caption timing and the tutorial manifest. | `tests/narrate.py` |
| **gTTS (Google Translate text-to-speech)** | Generated the spoken narration for the five tutorial clips at build time. The audio is bundled as `.mp3` files; the app makes no call to it at runtime. | `assets/tutorials/*.mp3` |
| **FFmpeg** | Encoded the tutorial clips (H.264/AAC, faststart) and muxed the narration onto the recordings. | `assets/tutorials/*.mp4` |
| **GitHub** | Public repository hosting for judges. | github.com/RIP09/FitStreak |
| **Upstash Redis** and **web-push** | Keep opt-in reminder registrations, keep owner-chat threads and messages, and send reminders and chat notifications through the browser's push service. Server only. | `lib/push-store.js`, `lib/push-routes.js`, `lib/chat-store.js`, `lib/chat-routes.js` |
| **Vercel (Hobby plan)** | Static hosting, clean URLs, and server functions only for the opt-in reminder and the owner chat. | fitstreak-pi.vercel.app |

**AI, stated plainly.** The coach, the alerts and the plan are a deterministic rule engine written
in JavaScript: they compute from the entries and never call a model. The only AI-generated material
in the build is the tutorial narration, which is synthetic speech generated with Google's
text-to-speech service through gTTS at build time, and the code itself, which was written with
Instinct and reviewed by the author. No language-model API, key or endpoint is used anywhere at
runtime.

**Deliberately not used:** no analytics, no cookies, no trackers, no third-party scripts, no CDN
requests. Two features talk to a server and nothing else does: the optional daily reminder under
[Scheduled reminders](#scheduled-reminders) and the [Contact the owner chat](#contact-the-owner-chat).

## Licence and permitted use

This repository is public so the IAIB organisers can inspect and run it. The notice is in
`NOTICE.md`:

> Copyright © 2026 Deepanshu Murmu. All rights reserved for the original FitStreak material. The
> IAIB organizers may inspect and run the project for judging. No additional permission to reuse,
> redistribute, or sell the original material is granted. GitHub's terms and third-party licenses
> still apply.

Third-party components (Tailwind CSS, the three text fonts, Heroicons) stay under their own
licences, with the full texts and attributions in `THIRD-PARTY-NOTICES.md` and
`third-party/LICENSES/`. A public repository on GitHub can still be viewed and forked by other
GitHub users, and the notice does not change that.

## Scheduled reminders

Activity data, entries, goals and history never leave the browser. Scheduled reminders are separate, off by default, and do not need an account. If you opt in, FitStreak schedules one reminder each day between **8 and 9 PM India Standard Time**. Actual receipt can be delayed or blocked by the browser, device or push provider. In-page alerts keep working without the server.

**What is stored:** Upstash Redis stores your browser's push endpoint URL, its two Web Push encryption values (`p256dh` and `auth`), the fixed evening window, and a hash of the endpoint used to find the record. It also keeps a short-lived, project-wide run marker for the calendar date to prevent duplicate daily runs. It does not store names, accounts, activity entries, goals, minutes, history or sensor readings. Turning reminders off removes the server record when the app confirms removal. If storage is unavailable, the app says it could not confirm removal and lets you retry. Registrations reported expired or gone by the browser's push provider are deleted on a scheduled run.

### Deployment and checks

- The production Vercel project needs `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT`, `CRON_SECRET`, `UPSTASH_REDIS_REST_URL`, and `UPSTASH_REDIS_REST_TOKEN`. No values belong in this repository. Preview does not enroll subscriptions in the production store.
- The owner chat uses the same two Upstash variables and needs no new one. `CRON_SECRET` also authorises a passphrase reset for the owner app; that path is not linked from anywhere in the site.
- `vercel.json` declares one [Vercel Schedule](https://vercel.com/docs/schedules/configuration) at 20:00 `Asia/Kolkata`. On Hobby, the scheduler has a [15-minute dispatch window](https://vercel.com/docs/schedules/limits). The handler skips runs outside 20:00–20:59 IST rather than sending them late. One nightly run sends one generic notification per active registration, with a cap of 120 registrations. No second notification or time picker is offered.
- `GET /api/push-key` gives the browser the public VAPID key. `POST` and `DELETE` on `/api/push-subscription` are for browser opt-in and removal. The daily `GET /api/push` requires Vercel's bearer token and cannot send a custom message or use caller-supplied endpoints. When Redis cannot be reached, the write endpoints and scheduler fail without turning off local activity features.
- Run `npm ci`, `node --test tests/push.mjs`, and `node tests/push-ui.mjs`. After production deployment, check a real test browser's opt-in and opt-out, and verify the first scheduled run in Vercel. An unauthenticated request to `/api/push` should receive 401 and cannot trigger delivery.

## Contact the owner chat

`contact-owner/ContactOwner.html` is a live chat thread with the owner. There is no login: the first
message creates a thread id and a secret in this browser's local storage, and only that browser can
read the thread again. The page asks the server for new messages every five seconds while it is
open, which is the cheapest free option; there is no paid realtime service.

**What is stored:** Upstash Redis keeps the thread id, a hash of the browser's secret, each
message's text and time, a short preview of the last message, unread counters, and, only if reply
notifications are turned on, the browser's push endpoint and its two Web Push encryption values. It
stores no name, email, account, activity entry, goal, minute or sensor reading. A thread keeps its
last 300 messages and older ones drop off. **Delete this thread** removes the thread, its messages
and its notification registration. Clearing site data removes the browser's key, and the old thread
is then no longer reachable from that browser.

**Message actions:** each message can be edited by whoever wrote it (the other side sees an "edited"
time), deleted (the text goes and a placeholder keeps its place in the thread, and the owner may
delete any message in any thread as the moderation path), and reacted to with one of six fixed
emoji, one per person per message, tapping the same emoji again to remove it. Edits, deletes and
reactions reach the other side on its next poll without a reload, and share a limit of 40 changes a
minute per thread.

**Presence:** the visitor sees one dot for the owner in the thread header, and the owner sees one
per thread row and in the open thread, green while the other side's page has talked to the server
in the last 30 seconds and grey otherwise. Each side stamps a last-seen time, written at most once
every 15 seconds so a five second poll does not turn into a write on every poll; the owner's stamp
is one short-lived key, the visitor's lives on the thread record. Nothing has to be cleared: a page
that stops polling goes grey on its own, and a stamp that cannot be read is treated as offline
rather than failing the poll.

**Owner side:** `owner/OwnerChat.html` is a separate app that lists every thread with unread counts
and answers in one click. It is not linked from the app, it is marked `noindex`, and it asks for no
account: a passphrase the owner sets once, stored as a salted scrypt hash, with a session token
after that. A one-time claim link sets the passphrase and expires 24 hours after the build that
issued it. Limits keep the free tier sane: 1000 characters per message, 10 messages a minute per
thread, 400 threads at a time, and 300 messages kept per thread. Messages are plain text and are
rendered as text, never as markup.

## Exporting the log

**Backup & export** in the menu, or `?backup=1`, opens one row of downloads. Each button saves a
file with a dated name, and one line under the row says what each file is for. Nothing is asked
first, and nothing is uploaded.

| Button | File | What it is for |
| --- | --- | --- |
| Download JSON | `fitstreak-backup-YYYY-MM-DD.json` | The full backup. Restore reads this file and puts the log back exactly as it was. |
| Download CSV | `fitstreak-sessions-YYYY-MM-DD.csv` | The rows for a spreadsheet. Not used for restoring. |
| Download Markdown | `fitstreak-sessions-YYYY-MM-DD.md` | A summary, minutes by activity and a table, readable anywhere Markdown is. |
| Download text | `fitstreak-sessions-YYYY-MM-DD.txt` | The same log as plain text, grouped by day. |
| Download HTML report | `fitstreak-report-YYYY-MM-DD.html` | One self-contained page: summary cards, the weekly bar, minutes by activity and every session. No script, no external file, opens offline. |
| Add to calendar (.ics) | `fitstreak-sessions-YYYY-MM-DD.ics` | One all-day event per session for Google Calendar, Apple Calendar or Outlook. All-day because the log records a date, not a start time. |
| Print or save as PDF | the browser's print dialog | Prints the same report. "Save as PDF" in that dialog is the PDF export; the app bundles no PDF library. |

Every format leaves esports minutes out of the physical totals, the same as the dashboard, and says
so. The files are built from the log in this browser. There is no XLSX export: CSV already opens in
Excel and Google Sheets, and a spreadsheet library would add a large download for a format that was
not asked for.

## Icons

Heroicons 2.1.5 (MIT, Tailwind Labs), 24px outline, embedded inline in `js/icons.js` so nothing is fetched at runtime. The shared header and menu use Heroicons now; the remaining pages are being converted one at a time.
