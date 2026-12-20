// Serves the last build, to look at it by hand:  node tools/browser/serve.mjs [port]
import { serve } from './chrome.mjs';

console.log((await serve(undefined, +(process.argv[2] ?? 4470))).url);
