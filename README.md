# Strings

A personal course and practice room for electric guitar, written for someone who already plays violin but has never played guitar. It runs entirely in the browser, needs no account, and works offline after the first visit.

**Live:** https://strings-neon.vercel.app

## What it does

- **Today's lesson:** one button on Home opens a short run of pages, one task each: shapes, a change, then a chord progression. Your place is saved after every page.
- **Learn:** nine phases, over 100 written lessons with demonstrations, exercises, a piece, common mistakes and a self-check; specialised paths; milestones.
- **Practise:** a longer custom session planned from your lessons, history and available time; vertical chord diagrams that follow the beat, tab with a synchronised fretboard, looping, tempo control and two microphone modes (wait for me, follow the tempo).
- **Tools:** tuner, metronome, bend and vibrato displays, note detector, latency calibration.
- **Explore:** fretboard, chords, scales, ear training, theory, technique clinic.
- **Play:** original pieces, backing tracks, your own tabs, recordings kept on the device.
- **Keep:** progress, journal, JSON backup and restore, CSV export.

## Run it

Needs Node 22 or newer.

```sh
npm install
npm run dev        # http://localhost:5173
npm test           # unit and content tests
npm run build      # type-check, then build to dist/
npm run preview    # serve the build, including the service worker
```

There are no environment variables, keys or paid services. The microphone needs `localhost` or HTTPS.

## How it is built

React, TypeScript and Vite, with plain CSS. State is one Zustand store saved to IndexedDB.

| Folder | Holds |
| --- | --- |
| `src/content` | Lessons, exercises, pieces, clinic, theory, as typed data |
| `src/lib` | Music theory, tab parser, synthesis, scheduling, pitch detection, planner. No React |
| `src/components` | Fretboard, tab player, tuner, metronome and other shared parts |
| `src/pages` | One file per section, loaded on demand |
| `src/store.ts` | Saved data, migration, import validation, export |
| `tests` | Theory, chords, tab, pitch, planner, timing and content checks |

Main decisions:

- **Local first.** There is no server. Progress, recordings and imported files stay in one browser. The cost is no sync between devices; the JSON backup moves progress by hand.
- **Sound is synthesised.** Plucked strings use the Karplus–Strong method, and the band is generated too. This avoids sample licences and large downloads, and lets bends, slides and mutes follow the tab. It sounds like a guitar sketch, not a recording.
- **One clock.** A worker wakes the scheduler, which books notes ahead on the audio clock. The cursor and fretboard read the same clock, so they do not drift from the sound.
- **Pitch detection runs on the device** with the YIN algorithm. It judges single notes only. Strummed chords are never graded automatically; the app asks you.
- **Honest skill levels.** Finishing a lesson only marks a skill as introduced. Higher levels need logged practice, and skills fade when unused.
- **Finishing is your call.** A lesson counts when you press the last button, after seconds or an hour, and the real time is stored. Stopping early is saved as unfinished; discarding removes it.
- **Content is data, and tests read it.** They parse every tab, count every bar, check that every reference exists and compare chord shapes with their notes.

### Writing tab

`string.fret:length{technique}`, for example `4.5:8 4.7 3.5 3.7{~} | @Am:1`. String 1 is high E. A length stays in force until changed. `r` is a rest, `x` a muted strum, `%` repeats the bar, `@Am` plays a chord. `[Am]` takes no time and says which shape is held, so partial strums and picking still show the whole chord. The full syntax is in the app under Repertoire, "Add a piece".

### Adding a lesson

Add it to the matching `src/content/p*.ts` file, following a neighbour. `npm test` reports broken references, bad tab and uneven bars.

The order of daily lessons and the pages of each chord lesson are in `src/content/daily.ts`. A lesson without its own pages there uses its exercises and piece. Finishing, resuming and discarding live in `src/lib/session.ts`.

## Deployment

GitHub is connected to the Vercel project `strings`.

1. Work on a branch and push. Vercel builds a preview.
2. Run `npm test` and `npm run build`, and check the change in a browser.
3. Merge to `main`. Vercel runs the tests, builds, and publishes to production. A failing test stops the release and leaves the previous one live.

Settings shows the commit that is running. To roll back, promote an earlier deployment in Vercel or revert the commit. An open copy of the app offers to update when a new version is ready.

## Limits

- The microphone features were tested with generated audio, not a real guitar, amp or room. Expect to adjust the noise threshold and calibrate latency.
- Audio analysis cannot see posture, tension or hand position, and does not grade chords.
- With speakers, listening pauses while the app plays so that it does not hear itself. Headphones or a direct input avoid that.
- Clearing site data deletes everything. Recordings and imported files are not in the JSON backup; download them separately.
- Checked in desktop Chrome at phone, tablet and desktop sizes. Safari, Firefox and real phones have not been tested.
