# Monster Rush VR

An original, fast-paced Gorilla-style VR tag prototype built with Three.js and WebXR. It is designed for GitHub Pages and standalone Quest Browser testing.

## Run on GitHub Pages
1. Create a public GitHub repository.
2. Upload `index.html`, `style.css`, `game.js`, and `README.md` to the repository root.
3. Open **Settings → Pages**.
4. Set deployment to **Deploy from a branch**, choose `main` and `/ (root)`.
5. Open the published HTTPS Pages URL in Quest Browser.
6. Press **PLAY**, then **ENTER VR**.

## Controls
- Desktop: WASD, mouse look, Space to jump, Shift for boost.
- Quest: enter VR and swing tracked controllers downward to propel yourself.
- Touch a survivor while in monster mode to tag them.

## Notes
This is an original prototype, not a copy of Gilla's proprietary source, maps, branding, or assets. NPCs use simple local steering and are not real online players. The first version prioritizes fast locomotion, hand/controller-driven movement, basic obstacle collision, and NPC tag gameplay.

## Next development targets
- Better hand-surface collision and robust arm-swing locomotion.
- More reliable VR floor-height calibration.
- Smarter NPC navigation and hiding behavior.
- Round lobby, team selection, monster selection, and settings.
