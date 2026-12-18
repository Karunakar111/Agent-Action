# Camera frames

The prototype shows one camera frame per case. All three are set in
`data/evidence.json`, and all three are simulated images, so `simulated`
stays `true` and each frame is captioned "Simulated camera view".

| Case | Camera | Image | Frame time (on screen) | Subject |
| --- | --- | --- | --- | --- |
| `evt-2291` | DOCK-03 | `public/evidence/dock-03.webp` | 2026-08-04 14:25:40 | A trailer with its tractor unit, stationary inside the painted Loading Zone C markings. |
| `evt-2292` | GATE-01 | `public/evidence/gate-01.webp` | 2026-08-04 14:25:50 | A white panel van stopped at the closed entry barrier. |
| `evt-2293` | DOCK-05 | `public/evidence/dock-05.webp` | 2026-08-04 14:25:55 | A person in a high-visibility vest walking in the marked vehicle lane beside bay 4. |

## What each field does

- `src`, `width`, `height`: the image, 16:9 at 1920 x 1080. It is shown
  with its aspect ratio kept, cropped top and bottom to fit wider frames.
  No grain, blur or filter is added.
- `capturedAt`: the frame time. It must equal the case's `lastSeenAt` in
  `data/events.json`; a unit test checks this.
- `box`: the subject's bounds in percent of the image. Measured by eye at
  full resolution against each image.
- `anchor`: where the booking annotation's leader meets the box, in percent.
  It is the top centre of the trailer's box. Only DOCK-03 shows an
  annotation.
- `zone`: the painted Loading Zone C outline in the image, in percent. Kept
  as data only; the interface does not draw it, because the markings are in
  the picture.
- `label`: names the subject under the box, for example "Van R-2208-M at
  the barrier". The console adds ", since" and the arrival time. Without a
  label, the subject is named as a trailer by plate and stop time.

While `src` is `null`, the console draws its fallback still for that case.

## Replacing an image

1. Put the file in `public/evidence/` and point `src` at it.
2. Keep 16:9 and set `width` and `height` to the file's size.
3. Keep the subject in the middle 60% of the width and clear of the top 25%
   (where the booking annotation hangs) and the bottom 12% (where the camera
   id, time and caption sit). The label sits just under the box.
4. Measure `box` and `anchor` again against the new image, and update `alt`.
5. Keep `capturedAt` equal to the case's `lastSeenAt`, or change both.
6. Check the case in the console at 1440 x 900, 1366 x 768 and 390 x 844.
