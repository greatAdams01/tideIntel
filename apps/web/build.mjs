import {build} from 'vite';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root=path.dirname(fileURLToPath(import.meta.url));
await build({root,configFile:path.join(root,'vite.config.js')});
