const { spawn } = require('child_process');
const path = require('path');

const projectDir = path.resolve(__dirname, '..');
const playwrightCli = path.join(
  projectDir,
  'node_modules',
  '@playwright',
  'test',
  'cli.js'
);
const bddRunner = path.join(projectDir, 'scripts', 'run-bdd-browsers.js');

function run(scriptPath, label, args = []) {
  return new Promise((resolve) => {
    const child = spawn(process.execPath, [scriptPath, ...args], {
      cwd: projectDir,
      stdio: 'inherit',
    });

    child.once('error', (error) => {
      console.error(`Failed to start ${label}:`, error);
      resolve(1);
    });
    child.once('close', (code) => resolve(code === 0 ? 0 : 1));
  });
}

(async () => {
  const playwrightExitCode = await run(playwrightCli, 'Playwright tests', ['test']);
  const bddExitCode = await run(bddRunner, 'BDD tests');
  process.exitCode = playwrightExitCode || bddExitCode;
})();
