const { spawn } = require('child_process');
const path = require('path');

const projectDir = path.resolve(__dirname, '..');
const cucumberCli = path.join(projectDir, 'node_modules', '@cucumber', 'cucumber', 'bin', 'cucumber.js');
const configuredBrowser = process.env.CUCUMBER_BROWSER;
const browsers = configuredBrowser
  ? [configuredBrowser]
  : ['chrome', 'firefox', 'edge'];
const cucumberArgs = process.argv.slice(2);
if (cucumberArgs.length === 0) {
  cucumberArgs.push('BDD/features');
}

function runForBrowser(browserName) {
  return new Promise((resolve) => {
    const child = spawn(process.execPath, [cucumberCli, ...cucumberArgs], {
      cwd: projectDir,
      env: { ...process.env, CUCUMBER_BROWSER: browserName },
      stdio: 'inherit',
    });

    child.once('error', (error) => {
      console.error(`Failed to start Cucumber for ${browserName}:`, error);
      resolve(1);
    });
    child.once('close', (code) => resolve(code === 0 ? 0 : 1));
  });
}

(async () => {
  let hasFailures = false;
  for (const browserName of browsers) {
    const exitCode = await runForBrowser(browserName);
    hasFailures = hasFailures || exitCode !== 0;
  }
  process.exitCode = hasFailures ? 1 : 0;
})();
