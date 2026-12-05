// Keep the original direct preview command working through Vite.
import {createServer} from 'vite';
import {fileURLToPath} from 'node:url';
const server=await createServer({root:fileURLToPath(new URL('.',import.meta.url))});
await server.listen();server.printUrls();
