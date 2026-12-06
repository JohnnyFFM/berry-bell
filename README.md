# Berry Bell

A quick 3D reaction game for small children, for one to four players on one tablet: four animals sit around a tree stump, flip plates of fruit in turn, and whoever spots the match first smacks their toadstool to ring the bell.

**Play:** https://johnnyffm.github.io/berry-bell/

It can be installed as an app from the browser menu ("Install" / "Add to Home Screen") and then runs fullscreen and offline.

- Ring when exactly five of one fruit lie on the table, counted over all open plates
- Every animal is a child, the computer, or not playing; a child alone gets a computer to play against. The computer comes in three speeds (turtle, rabbit, cheetah), picked on the same screen: the turtle waits three and a half to five and a half seconds before it rings, the cheetah about one. Two children can sit side by side or face to face; every finger counts on its own, so both can tap at the same moment
- Nobody drops out: a right ring wins all open plates, a wrong one hands a plate from the own stack to every other player. A toadstool answers every hit at once and can be hit without a break. Whoever has collected the most plates when the stacks are empty wins
- After a few seconds the matching fruit starts to hop, so the youngest get their chance (can be switched off)
- English and German, with spoken lines, so no reading is needed

Settings for parents (hold the small gear on the title screen for three seconds): game length, how quickly the computer rings, seating, hint, sound, music, voice, language.

## Development

- `src/` holds the game: `index.html`, `style.css` and the scripts, which are joined in file-name order.
- `node build.js` writes the installable version into `docs/`, which GitHub Pages serves, and raises the version number (`--keep` leaves it).
- `node test-rules.js` checks the rules without a browser.
- Spoken lines: `node voice-lines.js`, then `python make-voice.py` (needs `pip install edge-tts`), then build. The voices are trial voices and need replacing before any paid release.
- Icons: `node make-icons.js` photographs the game itself (`docs/index.html#icon`), then build again.
- On a keyboard: A/S, K/L, F/G and H/J are flip/ring for the first to fourth child; `index.html#play` starts a game at once.

## Copyright

© 2026 JohnnyFFM. All rights reserved.

The source is public so the game can be hosted here. No licence is granted to copy, modify or redistribute the code, the name, the characters or the artwork.

Third-party: [three.js](https://threejs.org) r128 (MIT licence), bundled as `docs/three.min.js`. The music is our own and is synthesised in the browser.
