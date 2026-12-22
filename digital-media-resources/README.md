# Digital Media Resources

[Open Lab Sim](https://ragingaxolotl-art.github.io/Student-tools-/digital-media-resources/lab-sim/) · [Go directly to Lighting Lab](https://ragingaxolotl-art.github.io/Student-tools-/digital-media-resources/lighting/)

## Classroom tools

| Open on GitHub Pages | What students can do |
| --- | --- |
| [Lighting Lab](https://ragingaxolotl-art.github.io/Student-tools-/digital-media-resources/lighting/) | Move a light, compare shadows and save a PNG. |
| [3D Shapes](https://ragingaxolotl-art.github.io/Student-tools-/digital-media-resources/shapes/) | Rotate a solid and see its 2D projection. |
| [Bird Wing Lab](https://ragingaxolotl-art.github.io/Student-tools-/digital-media-resources/bird/) | Step through wing motion frame by frame. |
| [Viseme Lab](https://ragingaxolotl-art.github.io/Student-tools-/digital-media-resources/) | Switch between Cartoony and [Realistic](https://ragingaxolotl-art.github.io/Student-tools-/digital-media-resources/#realistic) to compare the same sound or phrase. |
| [Alien Talker](https://ragingaxolotl-art.github.io/Student-tools-/digital-media-resources/alien/) | Animate a conversation between characters. |

## Viseme models

Cartoony opens by default. Realistic loads on first selection and has a moving side diagram, four viewing modes and PNG export. Its phrase player is silent. Use Cartoony to hear the full sentence. The tabs share phrases you type and sound selections. A manually adjusted pose stays with its own model. The original Beta and version picker still use the existing code prompt.

The Realistic viewer uses the supplied skull and jaw, fitted dental arches, and a procedural face and tongue. The binary meshes in `dist/client/realistic/meshes` store two little-endian uint32 counts (vertices and indices), XYZ signed 16-bit coordinates at 128 units per millimeter, one occlusion byte per vertex, padding to an even byte offset, and uint16 triangle indices. The model credits and licenses are in Guide.

## Editing and previewing

This project is based on site version 46 (source commit `079110de12e9389c5ac008ccb335a32b5d8f9b18`). The browser files in [dist/client](dist/client/) are the working source, including [archived versions](dist/client/versions/) and [Anatomy Beta](dist/client/anatomy.html). No bundler is required. From this directory run `python3 -m http.server 8000 --directory dist/client` and open [localhost:8000](http://localhost:8000/). With Node.js 22 or newer, run `npm ci` and `node --test tests/*.test.mjs` here to test the labs.

Pushing to `main` publishes the contents of `dist/client` under `/Student-tools-/digital-media-resources/` using the [repository workflow](../.github/workflows/pages.yml). It keeps the existing site at the repository root and the separate Arena Lab. The workflow inside this subdirectory is a template for running the project on its own.

## Saved poses

GitHub Pages is static. On first use, choose a four-digit PIN for this browser. The PIN and poses are local to that browser profile. Clearing the site's browser storage resets them. This local editor lock cannot change the shared classroom presets.

For a separate server deployment, the Worker is in `dist/server`. It needs an `ASSETS` binding for `dist/client`, a D1 database bound as `DB` with the migration in `drizzle/`, and a private `PRESET_PIN_HASH` environment setting (lowercase SHA-256 hex of the server editor PIN). No live database contents or server PIN are included.
