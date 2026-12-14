// Runs the app from the production renderer build and the packaged backend JAR.
import { requireBuilt, runElectron } from './electron.mjs';

requireBuilt('apps/backend/target/flowforge-backend.jar', 'npm run build');
requireBuilt('apps/desktop/dist/index.html', 'npm run build');
process.exit(await runElectron());
