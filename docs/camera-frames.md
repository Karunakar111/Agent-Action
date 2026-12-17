# Camera frames: replacement brief

The prototype shows one camera frame per case. All three are set up in
`data/evidence.json`. Today only Dock camera 3 has an image, and it is a
simulated render. The other two slots are empty, so the console draws its
fallback still for them. Nothing else in the code needs to change to swap
an image in.

## What each frame should show

| Case | Camera | Frame time (on-screen) | Subject |
| --- | --- | --- | --- |
| `evt-2291` | DOCK-03 | 2026-08-04 14:25:40 | A trailer with its tractor unit, stationary inside the painted yellow Loading Zone C markings, beside trailers backed into dock bays. Doors shut, no one near it. |
| `evt-2292` | GATE-01 | 2026-08-04 14:25:50 | A white panel van stopped at the closed entry barrier, nose to the barrier arm. |
| `evt-2293` | DOCK-05 | 2026-08-04 14:25:55 | A person in a high-visibility vest walking in the marked vehicle lane beside bay 4. |

## Look, so the three match

- Photorealistic fixed CCTV view: high and angled down, slightly wide lens,
  daylight, muted colour, mild compression. The same depot in all three:
  grey concrete, yellow floor paint, dock doors.
- 16:9, at least 1920 x 1080, JPEG or WebP.
- No text burned in. The camera id, date and time are drawn by the
  interface along the bottom edge, so leave the bottom 12% visually quiet.
- Keep the top 25% clear of the subject. The booking annotation hangs there.
- Keep the subject roughly in the middle 60% of the width. The frame is
  cropped to a wider shape on desktop and must still show the subject.
- No real company names, logos, readable plates or identifiable faces.

## Swapping one in

1. Put the file in `public/evidence/`, for example `gate-01.jpg`.
2. In `data/evidence.json`, under the case id, set `src` to
   `/evidence/gate-01.jpg`, and `width` and `height` to the file's size.
3. Set `simulated` to `false` only if it is a real camera frame. While it
   is `true`, the frame is captioned "Simulated camera view".
4. Measure the subject's bounds as `box` (`left`, `top`, `width`,
   `height`) and the point where the annotation attaches as `anchor`
   (`x`, `y`, usually the top centre of the box), all in percent of the
   image. Update `alt` if the picture differs from the description above.
5. Keep `capturedAt` equal to the case's `lastSeenAt` in
   `data/events.json`, or change both. The timeline depends on it.
6. Check the case in the console at 1440 x 900, 1366 x 768 and 390 x 844.

For DOCK-03, `scripts/render-cctv.py` rewrites `box`, `anchor` and `zone`
for the simulated render only. A photo needs them measured by hand.
