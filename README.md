# Vellune Watch Studio

An offline-capable 3D design studio for mechanical watch builds. The entire watch, including the dial, hands, fluted bezel, crown, articulated bracelet, movement and optics, is built locally with Three.js.

![Studio](docs/screenshots/studio.png)

[NH38](docs/screenshots/Emerald.png) · [Dial macro](docs/screenshots/Macro.png) · [Back](docs/screenshots/Back.png) · [Lume](docs/screenshots/mixed-lume.png) · [Wrist estimate](docs/screenshots/wrist.png) · [Mobile](docs/screenshots/mobile.png)

See the [master specification](docs/specs/vellune-master.md), [Phase 1B criteria](docs/specs/phase-1b.md) and [original project brief](docs/PROJECT_BRIEF.md). For current work, see the [multi-agent handoff](HANDOFF.md) and [NH38 dial diameter specification](docs/specs/nh38-dial-diameter.md).

## Launch

Use Node.js 26 with npm. The lockfile was generated with Node 26.14.0 and npm 12.2.3.

```sh
npm ci
npm run dev -- --host 127.0.0.1 --port 5173
```

Open [the studio](http://127.0.0.1:5173/). Use a current WebGL 2 browser with hardware acceleration. Installed dependencies include the fonts, icons and renderer. No server account, API key, external asset request or network connection is required after installation. The optional reference and product links open external sites.

## Design a watch

- Click the design name to choose from 13 presets, including nine NH38 designs. Start with Emerald Open Heart for an exposed balance or Heritage Cream for a closed dial. You can also expand **Movement**, select **NH38** and toggle **Open heart**. Both layouts omit the date. The dial opening stays in the same place across case sizes.
- Try **Celestial Blue**, **Glacier White** or **Mineral Coast** for three NH38 open-heart designs. Under **Dial**, apply Stardust, Frost or Stone to any color. Under **Case & bezel**, the chapter ring changes the narrow band around the dial. Original keeps the plain metal surface. Black, Silver and Blue add a printed minute scale.
- In **Case & bezel**, select **Dive** to reveal the insert. Choose a swatch or a custom color. Turn on **Two-tone insert** to set the bottom half separately. Choose Ceramic, Aluminum or Sapphire and an Elapsed, Countdown or GMT scale. Bezel metal controls the rim. Insert options remain saved when you switch away.
- Choose Diver, Vintage or Integrated for additional case profiles. Crown guards and the 3, 4 and 9 o'clock crown positions change the preview only. Confirm the movement, stem, dial feet and aperture layout with a supplier.
- Try Meteorite, Mother of pearl, Enamel, Skeleton, Aventurine or Waffle in **Dial**. In **Hands**, select Snowflake, Cathedral, Syringe or Skeleton. Set **Seconds hand style** to Rocket for a lume filled rocket modeled on a 13.5 mm aftermarket part. Custom hour and minute colors are independent of the base metal and seconds hand.
- In **Bracelet**, try Rubber, NATO, Mesh or Beads of rice. Taper sets the total width reduction in millimetres. Use **Use original taper** to return to the style default.
- Select **NH34** in Movement for a red GMT arrow and an inner 24-hour scale. The offset shifts the arrow by whole hours relative to the displayed time. It leaves the date unchanged. Select **Manual** for a generic hand-wound design without a calendar, magnifier or rotor. Editing the Manual secondary text keeps the automatic label intact. Returning to a date movement restores the previous lens setting.
- Open each row in Customize. Under **Dial**, choose one of 15 colors or use the custom color picker. Under **Bracelet**, select **Leather** to choose Onyx, Espresso, Cognac, Oxblood, Indigo or a custom color. Scroll the inspector for additional controls. Choose separate lume pigments and emitted colors under Lume, then use the moon icon to preview darkness.
- Choose **Dial > Upload dial image** for a PNG, JPEG or WebP up to 10 MB. A transparent PNG lets the dial finish show through. The artwork is centered under the hands and markers. Adjust scale and rotation, replace it or remove it. Turn off Branding if the artwork includes lettering. The studio converts the image locally to a PNG up to 1024 pixels on its longest side and shrinks it further if needed for storage. Saved builds and exported JSON include the image. Browser storage is finite, so export a backup before clearing data or moving to another browser.
- Drag or touch the watch to orbit. Use the wheel, pinch or zoom buttons to inspect it. The percentage resets the camera. The view menu includes Macro, Bracelet and Back. Back hides the strap to reveal the exhibition window.
- The bottom toolbar controls rotation, exploded view, time, PNG export and fullscreen. The camera exports a 3200-pixel long edge on a solid background. The watch starts on local time with smooth seconds. Use **Display time** to select **Photography · 10:10** or enter a fixed time. Turn **Live local time** back on to resume. The calendar is a manual design setting.
- In **Build summary**, choose **Compare wrist fit** to compare two case sizes at one scale. You can replace the circular estimate with your measured wrist width and enter a lug-to-lug length for the first diagram. Only the case size is applied to the build.
- With NH38 selected, expand **NH38A dimensions & dial clearance** in Build summary. When no diameter is recorded, the calculator shows 28.50 mm as an example. Use the 28.50, 29, 30 or 31 mm shortcuts or enter a proposed diameter from 1 to 60 mm with up to two decimal places. Press Enter, move focus away from the input or close the dialog to update the active build. Use **Save build** to retain it in local storage. Changing case size keeps your entry. A new preset or reset clears it. The comparison uses the modeled opening and does not change the 3D dial or confirm supplier fit.
- Build summary includes a parts list. Add your own USD amounts, shipping, tax amounts and optional web links. Applying changes updates the current design. **Save build** stores a new copy in this browser's local storage. My builds supports loading, renaming, duplicating and deleting. Use JSON to back up or move a build between browsers and origins. Camera, time and lighting are session settings. Undo and redo apply to design edits, including parts and preset changes.
- The current design saves itself in this browser and returns after a refresh. With several tabs open, the last edit wins. If storage is full or blocked, the studio says so once. Use JSON export to keep a copy.
- Select the **Share** icon to copy a link to the design. The link holds the name and design settings. It leaves out prices, product links, the recorded dial diameter and the dial image. An opened link does not replace your own design until you edit it. Undo returns to your design.
- No purchase or supplier validation happens in the app. A new preset starts with an empty parts list. Changing components in an existing build retains its manual list for you to review.

## Verification

```sh
npm test
npm run build
npm run test:browser
node tests/artwork.mjs
node tests/foundation.mjs
node tests/phase1.mjs
node tests/components.mjs
node tests/performance.mjs
node tests/launch.mjs
```

The artwork and foundation tests default to Microsoft Edge. The main browser test uses the running development server and a local Google Chrome installation in an isolated Playwright profile. Set URL to override the server address or PW_CHANNEL to choose a different installed Chromium channel. Screenshots, an exported JSON file and the PNG appear in test-results. Run npm run preview to serve the production output from dist.

Pass scenario names to run part of the launch suite, for example `node tests/launch.mjs drafts share`. It needs the development server.

## Build for a website

The output in `dist` is static and needs no server code. Set `SITE_URL` to the full public address so link previews get absolute addresses. A path in the address also becomes the base path for all files.

```sh
SITE_URL=https://example.com/studio/ npm run build
```

Without `SITE_URL` the build works at a domain root and omits the canonical address and the preview image. Run `node scripts/preview-image.mjs` with the development server running to make `public/preview.jpg` again.

## Local usage reports

Run these commands from the repository root after npm ci. Neither command measures remaining subscription allowance.

- `npm run usage` sums local Claude CLI JSON results saved in `.tmp/opus/`. It counts a session ID once and separates input, output, cache reads and cache writes. Save one complete JSON result per independent nonpersistent call. Keep this ignored directory private. Files can contain generated work and session metadata.
- `npm run usage:claude` runs the pinned ccusage CLI offline and filters saved Claude sessions to this exact working directory. Other worktrees have separate project identifiers. No sessions is an expected result for nonpersistent workers.

Keep the two reports separate. A persistent run saved in both places could otherwise count twice. Neither report includes Codex.

## Architecture

- React owns design history, the editor, dialogs and transient session state in src/App.tsx and src/ui. src/config.ts defines the design schema and presets. src/builds.ts validates external data and handles version 1 JSON. src/draft.ts stores the current design. src/share.ts packs a design into a link and treats every incoming link as untrusted.
- src/session.ts holds the session options without Three.js, so the controls load before the 3D code. src/ui/Recovery.tsx catches render errors. After a graphics loss src/App.tsx starts a new studio on a new canvas.
- src/watch/shared.ts defines the parametric dimensions. One unit represents one millimetre. The dial face is at Z = 0, twelve points toward +Y and the viewer is on +Z.
- src/watch contains independent case, crystal, bezel, dial, marker, hand, bracelet, leather and movement modules. The bracelet samples a curved path by arc length. Repeated hardware uses instancing. Printed details are generated as texture maps. A shader modulates the sunburst reflection with the view and key light.
- src/scene creates a procedural high dynamic range environment, filtered metal surfaces, the camera rig and render loop. Each assembly is rebuilt only for relevant settings. Static frontal photography views skip redundant draws. Resources are released when assemblies change.
- See [technical references and limitations](docs/REFERENCES.md), [licenses](public/THIRD_PARTY_NOTICES.txt), [progress](PROGRESS.md) and [roadmap](ROADMAP.md).
