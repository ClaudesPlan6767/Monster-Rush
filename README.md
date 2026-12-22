# Monster Rush VR — movement and grip update

A Three.js/WebXR GitHub Pages prototype. This is an original game, not a copy of Gilla's source or proprietary assets.

## Install
Replace the files in the repository root with `index.html`, `style.css`, and `game.js`. Keep GitHub Pages set to `main` / root, then reload the published HTTPS URL in Quest Browser. A hard refresh may be needed.

## Quest controls
- Swing your arms to build horizontal momentum.
- Push a hand down while it is close to the floor to launch upward.
- Push a hand against a nearby obstacle to bounce away.
- As monster, hold the controller **GRIP** (squeeze button) near an NPC to pick it up.
- While holding the NPC, make a sharp downward hand movement near the floor to perform a stylized, non-graphic elimination. Releasing grip drops the NPC.

## Desktop controls
WASD to move, mouse to look, Space to jump, Shift to boost.

## Prototype limitations
Hand movement is inferred from tracked controller positions. This is not a full rigid-body hand simulation, and the simple collision system may need tuning on-device. NPCs are local bots, not networked players. The monster role currently starts after the two-minute round timer; a proper lobby/role-selection flow is a future feature.
