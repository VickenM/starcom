# Star Rift

Open index.html in a desktop browser with a shared keyboard. No installation, network connection or build step is needed. Keep index.html, game.js, art.js and arena.js together.

| Player | Rotate | Thrust | Fire |
| --- | --- | --- | --- |
| Cyan | A / D | W | Space |
| Red | Left / Right | Up | Enter |

Hold fire for repeated shots. Release thrust to coast. To brake, face opposite your motion and thrust. Each ship has ten hit points. The first player to win five rounds wins. Simultaneous destruction scores no points.

Escape pauses or resumes. M toggles sound. R starts a rematch after a match ends.

The central planet pulls both ships toward it. Approach at speed and aim past the edge to sling around it. Near the surface, gravity can overpower the engines. A collision bounces the ship and costs three hit points, compared with one for a laser. A ship trapped against the surface takes damage again after 0.65 seconds. The planet blocks shots.

Two layers of stars move and scale at different rates as the camera pans and zooms. Ships and shots wrap across both axes. The camera pulls back near the edges to keep both sides visible.

## Development

- arena.js runs the fixed-step simulation at 120 Hz.
- art.js draws the background and ships from geometric primitives.
- game.js handles input, audio, the HUD and rendering.
- Run `node arena.test.js` from the source folder to run the simulation tests.

For a future Android release, the four web files can be bundled in an Android WebView. This prototype requires a physical keyboard. Touch or controller input, Android packaging, signing and device testing remain future work.
