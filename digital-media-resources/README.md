# Digital Media Resources

[Lab Sim home](https://ragingaxolotl-art.github.io/Student-tools-/digital-media-resources/lab-sim/) · [Viseme Lab](https://ragingaxolotl-art.github.io/Student-tools-/digital-media-resources/) · [Use the original site with shared presets](https://viseme-mouth-lab.ragingaxolotl.chatgpt.site/)

This directory is an editable copy of the project from site version 46 (source commit `079110de12e9389c5ac008ccb335a32b5d8f9b18`). The files include the 3D models, libraries, archived versions and tests. The two sites do not sync automatically.

## Classroom tools

| Tool | Source |
| --- | --- |
| Lab Sim | [Lab chooser](dist/client/lab-sim/) |
| Viseme Lab and archived versions | [Viseme Lab](dist/client/index.html) · [Versions](dist/client/versions/) |
| Alien Talker | [Conversation and timing](dist/client/alien/) |
| 3D Shapes | [Rotation and projection](dist/client/shapes/) |
| Bird Wing Lab | [Wing motion and animation frames](dist/client/bird/) |
| Lighting Lab | [Light, shading, cast shadows and PNG snapshots](dist/client/lighting/) |
| Anatomy Beta | [Anatomy page](dist/client/anatomy.html) |

## Editing and previewing

The browser files in `dist/client` are the working source. No bundler is required. From this directory run `python3 -m http.server 8000 --directory dist/client` and open [localhost:8000](http://localhost:8000/). With Node.js 22 or newer, run `npm ci` and `node --test tests/*.test.mjs` here to test the labs.

Pushing to `main` publishes the contents of `dist/client` under `/Student-tools-/digital-media-resources/` using the [repository workflow](../.github/workflows/pages.yml). It keeps the existing site at the repository root and the separate Arena Lab. The workflow inside this subdirectory is a template for running the project on its own.

## Saved poses

GitHub Pages is static. On first use, choose a four-digit PIN for this browser. The PIN and poses are local to that browser profile. Clearing the site's browser storage resets them. This local editor lock cannot change the shared classroom presets.

For a separate server deployment, the Worker is in `dist/server`. It needs an `ASSETS` binding for `dist/client`, a D1 database bound as `DB` with the migration in `drizzle/`, and a private `PRESET_PIN_HASH` environment setting (lowercase SHA-256 hex of the server editor PIN). No live database contents or server PIN are included.
