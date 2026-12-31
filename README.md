# Star Com

[Play Star Com](https://vickenm.github.io/starcom/) in a desktop browser. Win five rounds to take the match.

![Star Com gameplay](preview.png)

## Online duel

1. Choose **Online → Host game**. Copy the eight-character code and share it privately with your opponent.
2. Your opponent opens the same game, chooses **Online**, enters the code and selects **Join game**.
3. The host flies the cyan ship (P1). The guest flies the red ship (P2). Either keyboard layout controls your own ship online.

Keep both tabs open and in the foreground. Either player can pause or resume. **Leave** ends the connection and restores your local game. Host a new room to reconnect.

The host runs the simulation and sends game state over WebRTC. The guest sends controls. PeerJS Cloud handles matchmaking, and WebRTC may use relay servers. Only share a room code with someone you trust. Some networks may block connections. No accounts or saved matches are required.

## Local duel

Play on one keyboard by default. For offline play, download the repository and open index.html with the JavaScript files and vendor directory alongside it.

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
- online.js handles room setup, remote input and match synchronization. The vendor directory contains PeerJS 1.5.5 and its MIT license.
- Run `node arena.test.js` from the source folder to run the simulation tests.

For a future Android release, the four web files can be bundled in an Android WebView. This prototype requires a physical keyboard. Touch or controller input, Android packaging, signing and device testing remain future work.
