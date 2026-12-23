import { ApiEnvironment } from './config/environment.js';
import { createApp } from './create-app.js';

const app = await createApp();
const { port, production } = app.get(ApiEnvironment);
await app.listen(port, production ? '0.0.0.0' : '127.0.0.1');
console.info(`Hestia's API is listening on port ${port}`);
