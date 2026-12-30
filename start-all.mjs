import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

function startProcess(name, cwd, command, args) {
  const child = spawn(command, args, {
    cwd,
    stdio: 'inherit',
    shell: true,
  });

  child.on('exit', (code) => {
    console.log(`[${name}] exited with code ${code}`);
  });

  return child;
}

console.log('Starting STOCKWISE Backend (port 5000) and Frontend (port 5173)...');
const backend = startProcess('BACKEND', path.join(__dirname, 'server'), 'npm', ['run', 'dev']);
const frontend = startProcess('FRONTEND', __dirname, 'npm', ['run', 'dev']);

process.on('SIGINT', () => {
  backend.kill();
  frontend.kill();
  process.exit(0);
});
