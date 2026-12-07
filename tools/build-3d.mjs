// Builds the 3D modules into js/dist with only the three.js parts they use.
// Run once after editing js/src: `node build.mjs` (needs `npm i three esbuild` in this folder or a parent).
import { build } from 'esbuild';
await build({
  entryPoints: ['js/src/globe.js', 'js/src/nut.js'],
  bundle: true, splitting: true, format: 'esm', minify: true, target: 'es2020',
  outdir: 'js/dist', chunkNames: 'three-[hash]', legalComments: 'none', logLevel: 'info'
});
