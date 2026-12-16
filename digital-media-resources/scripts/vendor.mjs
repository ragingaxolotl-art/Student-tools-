import { mkdir, copyFile } from 'node:fs/promises';
await mkdir('dist/client/vendor', { recursive: true });
for (const file of ['three.module.min.js', 'three.core.min.js']) await copyFile(`node_modules/three/build/${file}`, `dist/client/vendor/${file}`);
await copyFile('node_modules/three/examples/jsm/controls/OrbitControls.js','dist/client/vendor/OrbitControls.js');
await copyFile('node_modules/three/LICENSE','dist/client/vendor/THREE-LICENSE.txt');
await copyFile('node_modules/cmu-pronouncing-dictionary/index.js','dist/client/vendor/cmudict.js');
await copyFile('node_modules/cmu-pronouncing-dictionary/license','dist/client/vendor/CMUDICT-PACKAGE-LICENSE.txt');
await copyFile('node_modules/jspdf/dist/jspdf.umd.min.js','dist/client/vendor/jspdf.umd.min.js');
await copyFile('node_modules/jspdf/LICENSE','dist/client/vendor/JSPDF-LICENSE.txt');
