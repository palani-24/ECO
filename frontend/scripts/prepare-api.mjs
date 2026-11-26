import fs from 'fs';
import path from 'path';
import { execSync } from 'child_process';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const backendPkg = path.resolve(__dirname, '../../backend/package.json');

if (process.env.VERCEL && fs.existsSync(backendPkg)) {
  console.log('[Vercel Build] Installing backend dependencies for /api serverless functions...');
  execSync('npm --prefix ../backend install --omit=dev', { stdio: 'inherit' });
}
