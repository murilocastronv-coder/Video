# Guardians 3D renderer

The 3D camera, mesh models and ten world themes live here; physics/campaign
and multiplayer are unchanged in the public game bundle. Rebuild the static
WebGL IIFE using Three.js 0.169.0 (MIT, included in THREE-LICENSE.txt) and
esbuild 0.24.2. No external scripts are requested by the game.

From a directory containing these sources with those npm packages installed:

    esbuild sky3d_renderer.cjs --bundle --platform=browser --target=es2020 --format=iife --minify --legal-comments=inline --outfile=../public/cartas/sky-3d.js

Browsers without usable WebGL 2 use a CPU projection of the same 3D geometry, with cached tiles and character poses. Low frame rates
automatically lower the render buffer resolution without changing game state.
