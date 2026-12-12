# Pulse Riot 4.0

**[Play Pulse Riot in your browser](https://fslb10.github.io/pulse-riot/)** · [Controls](#playing-a-run) · [Weapons and power-ups](#arsenal-and-supplies)

Fight across a jungle river, an ice pass and a lava bridge in this 3D arcade shooter. Switch between overhead and first-person views with **V**.

For offline play, download [the standalone HTML file](https://raw.githubusercontent.com/fslb10/pulse-riot/main/docs/index.html) and open it in a WebGL 2 browser. No installation, local server or account is needed. Use landscape orientation on small screens.

Choose **Operatives** to rotate a 3D preview, adjust armor, accent and headgear, or set a starting weapon. Your browser keeps your loadouts, preferences and personal best locally when it permits storage.

## Performance

Press **G** during a run to show the frame rate, renderer, internal 3D resolution and graphics setting. **GPU** means the browser reported a recognized graphics device. **Software** means a software renderer is doing the 3D work. **WebGL** means the renderer could not be identified. The game reads this information locally.

In **Settings**, click **Graphics** to cycle through **Auto**, **Low** and **High**. Auto starts with full detail on a GPU and uses a lighter scene on a software renderer. It reduces resolution and effects when the frame rate drops, then restores detail after sustained smooth play. The interface scales independently. Low prioritizes speed. High fixes the scene budget at up to 1080p with additional effects. Existing Low preferences carry over from version 3.0.

If only one browser runs slowly, compare the **G** readouts with the same camera view. If the slow one says **Software**, check that browser’s graphics acceleration setting. Use Auto while troubleshooting.

## Aiming and sound

A cyan arrow beside your character shows your facing direction overhead. The dotted guide leads toward the crosshair. With the mouse, the center dot follows your pointer. With the arrow keys, touch controls or auto-fire, the crosshair projects out from the character. In first person the center dot stays in the middle of the view. An orange sight indicates a target in your aiming direction. White diagonal flashes indicate a hit, red ones a defeat and gold ones a critical hit.

**Settings** includes **Crosshair size** from 70% to 160% and **Aim guide** for the dotted line. The facing arrow remains visible with the guide turned off. An incoming shot uses a warm trail. Listen in stereo to locate approaching enemies and close passes. Music and effects have separate volume controls. **Low** graphics keeps the crosshair and projectile trails while disabling dynamic shadows, wet reflections and bloom.

## Playing a run

Choose **Campaign** on the main menu to pick your starting chapter or switch to **Arena**. Standard and Veteran difficulty apply to both modes. Veteran increases squad sizes, movement speed and enemy fire rate. Kill points get a 1.5× multiplier.

In Campaign, shoot the orange cores to break the three gates in each outdoor level. When the barrier turns green, move past it anywhere along its width. You can rush the exit for a time bonus or stay for extra kills and supplies. Then clear the indoor wave and fight a boss.

| Chapter | Route | Arena | Boss |
| --- | --- | --- | --- |
| 01 | Verdant Delta · Follow the jungle boardwalk | Relay Station | Jump over Ironclad’s expanding shockwave. |
| 02 | Glass Pass · Avoid or jump the frost vents as they erupt | Cryo Vault | Strafe between Tempest’s spiraling shots. |
| 03 | Cinder Span · Jump or dash through moving laser sweeps | The Foundry | Move diagonally out of Dreadnought’s crossing blast zones. |

Arena uses the original three enclosed stages, with 132 human soldiers and three bosses in a Standard run. Pick one of three upgrades between chapters in either mode. A clear unlocks Overdrive, which carries forward points and raises the challenge.

| Action | Desktop | Touch |
| --- | --- | --- |
| Move | W A S D | Left stick |
| Aim and fire | Aim with the mouse and hold left click, or use the arrow keys | Right stick |
| Automatic targeting and firing | Hold F | Aim and fire with the right stick |
| Jump or vault onto an orange crate | Shift or R | Jump button |
| Dash | Space | Dash button |
| Special | Q or right click | Skill button |
| Switch weapon | 1 to 8, E or mouse wheel | Tap current weapon |
| View all weapons | Tab | Pause → Weapons |
| Change view | V or camera button | Camera button |
| Performance display | G | — |
| Pause | Esc or P | Pause button |
| Mute | M or speaker icon | Speaker icon |

While airborne, steer with your usual movement keys. Jump to clear a low shot or dash through a group. Orange crates support your weight. Taller fan units block movement. You can still be hit when standing on a crate.

In first person, click inside the arena if the browser prompts you to capture the mouse. Esc releases capture. Gold hit markers indicate critical hits. Change look sensitivity, graphics quality, camera shake, music and effects under Settings.

| Operative | Height | Special |
| --- | --- | --- |
| Kira | 1.74 m | Pulse Nova damages nearby enemies and reflects enemy shots. |
| Atlas | 2.09 m | Fortress grants five seconds of invulnerability and double fire rate. |
| Sage | 1.83 m | Arc Link heals 35 HP and shocks up to eight targets. |
| Ren | 1.65 m | Ghost Blades sends out twelve tracking projectiles and grants two seconds of stealth. |

## Arsenal and supplies

All eight weapons have unlimited ammo. Press **Tab** to pause and choose a weapon, or switch instantly with its number. The Operatives screen lets you save a starting weapon for each character.

| Key | Weapon | Best use |
| --- | --- | --- |
| 1 | Pulse rifle | Sustained fire while running |
| 2 | Scattergun | Seven shots in a close-range fan |
| 3 | Rail lance | Piercing a line of enemies |
| 4 | Blast cannon | Explosive splash damage |
| 5 | Hornet | Three guided darts that can track separate targets |
| 6 | Ricochet | A piercing disc that rebounds twice |
| 7 | Arc caster | Lightning that jumps to three more targets |
| 8 | Inferno | A close-range stream that leaves enemies burning |

Walk near a glowing capsule to pull it in. Different bonuses can stack. Picking up a duplicate refreshes the effect.

| Mark | Effect |
| --- | --- |
| + | Repair up to 35 HP and 20 shield points |
| R | Rapid fire doubles the firing rate for eight seconds |
| S | Spread adds two side shots for ten seconds |
| A | Aegis blocks three hits |
| T | Time shift slows enemies and their projectiles for seven seconds |
| W | Wingman deploys an orbiting drone for twelve seconds |

Chain kills within 2.85 seconds for up to 5× points. Avoid damage for a few seconds to recharge your shield.

## Project files

- `src/` contains the game simulation, 3D models, arena generation, camera, effects, Web Audio score and controls.
- `assets/` contains the title artwork, portrait sheet, deck, wall and skyline images in WebP format. These images were generated with AI. The playable scene uses original procedural 3D geometry and materials. No reference footage is embedded.
- `build.mjs` bundles Three.js, the game, fonts and art into the HTML. Third-party license notices are embedded in the file.

To rebuild with Node.js, run `npm ci` and then `npm run build` in this directory. The build writes both `Pulse Riot.html` for local play and `docs/index.html` for GitHub Pages. The published game uses the `docs` directory on the `main` branch.

## Checks

- `node tests/expansion.mjs` checks the new weapons, drops, bosses and all 24 route and starting weapon combinations.
- `node tests/chapters.mjs` checks the chapter menu, arsenal, Arena and each route in both views. Add `--cpu` to use software rendering in an isolated Chrome session.

- `npm run test:perf` measures both views in an isolated Chrome session. Add `-- --edge` to use Edge, `-- --disabled` to simulate software rendering, or `-- --cap` to check the five-second opening hint at about 10 FPS after shader warmup.
- `node tests/timing.mjs` checks the game clock, movement, cooldowns, graphics settings and resolution budgets.
- `npm run test:physics` runs 13 movement, collision, enemy and aiming scenarios.
- `npm run test:feedback` verifies the visible crosshair pixels, saved reticle preference, stereo sound, mute, recovery and all eight weapon views in Chrome.
- `npm run test:motion` checks acceleration, stopping distance and wall collisions.
- `node tests/movement.mjs` captures the view behind a tall obstacle and tests looking up from the same position.
- `npm test` runs the physics checks and exercises the Chrome interface, four previews, both cameras, firing, skills, pause and settings.
- `npm run campaign` sends gameplay inputs in Chrome through the campaign and checks the Overdrive restart.
- `npm run test:sim` simulates seeded runs for all four characters with stationary and moving input.
- `npm run test:touch` checks portrait and landscape layouts in a touch-enabled Chrome session.
- `npm run test:edge` checks settings, overlapping mouse buttons, pointer lock, a defeat and retry, and offline loading in Edge.

Browser checks use Playwright with installed Chrome or Edge. Screenshots go to `tests/shots/`. With FFmpeg installed, `node tests/record.mjs` records a tour of the outdoor chapters in Chrome to `Gameplay.mp4` and replaces the previous clip. Each run is randomized.
