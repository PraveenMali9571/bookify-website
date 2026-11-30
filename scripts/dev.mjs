import { spawn } from 'child_process';

console.log('🚀 Starting Bookify Development Environment...');
console.log('📦 Backend API on http://localhost:5000');
console.log('🌐 Frontend Web on http://localhost:3000');
console.log('⌨️  Press Ctrl+C to cleanly stop all services\n');

// Start backend
const api = spawn('npm', ['run', '--prefix', 'apps/api', 'dev'], {
  stdio: 'inherit',
  shell: true,
});

// Start frontend
const web = spawn('npm', ['run', '--prefix', 'apps/web', 'dev'], {
  stdio: 'inherit',
  shell: true,
});

let isShuttingDown = false;

function cleanup() {
  if (isShuttingDown) return;
  isShuttingDown = true;
  console.log('\n🛑 Stopping all Bookify services cleanly...');

  try {
    api.kill('SIGTERM');
  } catch {}
  try {
    web.kill('SIGTERM');
  } catch {}

  setTimeout(() => {
    try {
      api.kill('SIGKILL');
    } catch {}
    try {
      web.kill('SIGKILL');
    } catch {}
    process.exit(0);
  }, 1000);
}

process.on('SIGINT', cleanup);
process.on('SIGTERM', cleanup);
process.on('exit', cleanup);

api.on('exit', (code) => {
  if (!isShuttingDown && code !== 0 && code !== null) {
    console.error(`❌ Backend exited with code ${code}`);
  }
});

web.on('exit', (code) => {
  if (!isShuttingDown && code !== 0 && code !== null) {
    console.error(`❌ Frontend exited with code ${code}`);
  }
});
