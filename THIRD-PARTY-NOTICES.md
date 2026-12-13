# Third-party notices

FitStreak's own code and content are copyright © 2026 Deepanshu Murmu, under the terms in
`NOTICE.md`. The components below belong to their authors and are used under their own licences.
Those licences are not narrowed by `NOTICE.md`. The full licence texts are in
`third-party/LICENSES/`.

## Tailwind CSS 3.4

- Copyright (c) Tailwind Labs, Inc.
- MIT License. Full text: `third-party/LICENSES/MIT-tailwindcss.txt`.
- Used as a build-time tool; the generated stylesheet is `assets/app.css`, which carries the
  Tailwind licence header.

## Bricolage Grotesque

- Copyright 2022 The Bricolage Grotesque Project Authors
  (https://github.com/ateliertriay/bricolage).
- SIL Open Font License 1.1, as recorded in the embedded font's own metadata.
- Full text: `third-party/LICENSES/OFL-1.1.txt`. Embedded in `assets/fonts.css`.

## Manrope

- Copyright 2019 The Manrope Project Authors (https://github.com/googlefonts/manrope).
- SIL Open Font License 1.1, as recorded in the embedded font's own metadata.
- Full text: `third-party/LICENSES/OFL-1.1.txt`. Embedded in `assets/fonts.css`.

## Spline Sans Mono

- Copyright 2022 The Spline Sans Mono Project Authors
  (https://github.com/SorkinType/SplineSansMono).
- SIL Open Font License 1.1, as recorded in the embedded font's own metadata.
- Full text: `third-party/LICENSES/OFL-1.1.txt`. Embedded in `assets/fonts.css`.

## Material Symbols Outlined

- Copyright 2026 Google LLC. All Rights Reserved, as recorded in the embedded font's own metadata.
- Distributed by Google with the Material Design icons under the Apache License 2.0
  (`third-party/LICENSES/Apache-2.0-material-design-icons.txt`). The embedded subset keeps the
  icon font's own copyright line above; it is used only for the interface icons.
- A 40 KB subset is embedded in `assets/fonts.css`.

## Design and logo

The FitStreak logo and the "Crisp Track" visual design come from the author's own Google Stitch
design export, which he supplied. The author treats the logo and the design as his own work, and
Google's Terms of Service state that content you create stays yours. Google's Stitch-specific
output terms could not be retrieved when this notice was written, so this line records the
author's position and is not a clearance from Google. The brief allows AI tools and app builders,
and the README discloses them.

## Names in the activity lists

Sport, game and tournament names in the activity, esports and sports catalogues (for example BGMI,
Free Fire MAX, cricket, badminton) belong to their respective owners. They are used only to label
an activity entry, and nothing here suggests any affiliation with or endorsement by those owners.

## Tutorial narration audio

- The five tutorial clips carry synthetic speech generated with Google Translate's
  text-to-speech service through the `gTTS` Python library, at build time only.
- The generated `.mp3` files are bundled in `assets/tutorials/` and shipped as part of this
  repository. The web app does not call that service at runtime.
- The narration text is FitStreak's own writing and is reproduced in `js/tutorials-data.js`.

## Build-time tools, not distributed

- **FFmpeg** encoded the tutorial videos and muxed the narration. It is a build tool; no FFmpeg
  binary or library is shipped in this repository.
- **Node.js** and **Python 3** run the tests and build scripts. Neither is shipped.
- **Google Chrome** is used headless by the test suite and the recorder. It is not shipped.

## Heroicons 2.1.5

The header, section menu and (from this build onward) the rest of the interface use
Heroicons, MIT licensed, copyright (c) Tailwind Labs, Inc.

  https://github.com/tailwindlabs/heroicons

The 24px outline SVGs are embedded inline in `js/icons.js` and in the pages, so no icon
font and no network request is needed at runtime. Path data is unmodified.

Material Symbols is still used by the pages that have not been converted yet; it is
attributed below and will be removed from this file once the last page is converted.

## Optional scheduled reminders (server only)

- `@upstash/redis`, Copyright (c) 2021 Upstash, Inc., MIT License. Full text: `third-party/LICENSES/MIT-upstash-redis.txt`.
- `web-push`, Mozilla Public License 2.0. Full text: `third-party/LICENSES/MPL-2.0-web-push.txt`.
- These packages run in the server functions. They are not loaded into the browser.
