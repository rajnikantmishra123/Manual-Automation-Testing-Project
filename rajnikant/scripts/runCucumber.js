const { spawnSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const {
  createReportPaths,
  generateExtentReport
} = require('../util/extentReport');

const PROJECT_ROOT = path.join(__dirname, '..');

function createTimestamp(date) {
  return (
    date.toISOString().replace(/[-:]/g, '').replace(/\.(\d{3})Z$/, '$1Z') +
    `-${process.pid}`
  );
}

function getSuiteName(args) {
  const configIndex = args.findIndex((arg) => arg === '--config' || arg === '-c');
  const configName =
    configIndex >= 0 && args[configIndex + 1]
      ? path.basename(args[configIndex + 1], '.js')
      : 'cucumber';

  if (configName === 'cucumber') {
    return 'all-scenarios';
  }

  return configName.replace(/^cucumber[.-]?/, '');
}

async function run() {
  const args = process.argv.slice(2);
  const startedAt = new Date();
  const suiteName = getSuiteName(args);
  const browser = (process.env.BROWSER || 'chromium').toLowerCase();
  const runName = `${suiteName}-${browser}-${createTimestamp(startedAt)}`;
  const reportDir = path.join(PROJECT_ROOT, 'reports', runName);
  const extentPaths = createReportPaths(suiteName, browser, startedAt);
  fs.mkdirSync(reportDir, { recursive: true });

  const result = spawnSync(
    process.execPath,
    [
      path.join(PROJECT_ROOT, 'node_modules', '@cucumber', 'cucumber', 'bin', 'cucumber.js'),
      ...args
    ],
    {
      cwd: PROJECT_ROOT,
      stdio: 'inherit',
      env: {
        ...process.env,
        CUCUMBER_REPORT_DIR: reportDir,
        EXTENT_SPARK_REPORT: extentPaths.sparkReportPath
      }
    }
  );
  const endedAt = new Date();

  if (result.error) {
    console.error(`Cucumber could not be started: ${result.error.message}`);
    process.exitCode = 1;
    return;
  }

  const jsonFiles = fs.readdirSync(reportDir).filter((file) => file.endsWith('.json'));
  if (jsonFiles.length === 0) {
    console.error(`No Cucumber JSON report was generated in "${reportDir}".`);
    process.exitCode = result.status === 0 ? 1 : result.status || 1;
    return;
  }

  let extentReportFailed = false;
  try {
    const extentResult = generateExtentReport({
      jsonFiles: jsonFiles.map((file) => path.join(reportDir, file)),
      paths: extentPaths,
      suiteName,
      browserName: browser,
      startedAt,
      endedAt
    });

    console.log(`Customized Extent report: ${extentResult.customReportPath}`);
    if (!extentResult.sparkReportGenerated) {
      console.error(
        `Extent Spark formatter did not create "${extentResult.sparkReportPath}".`
      );
      extentReportFailed = true;
    } else {
      console.log(`Extent Spark report: ${extentResult.sparkReportPath}`);
    }
  } catch (error) {
    console.error(`Extent report generation failed: ${error.message}`);
    extentReportFailed = true;
  }

  try {
    const reporterModule = await import('multiple-cucumber-html-reporter');
    const generateReport =
      reporterModule.generate ||
      (reporterModule.default && reporterModule.default.generate);

    if (typeof generateReport !== 'function') {
      throw new Error('The HTML reporter does not expose a generate function.');
    }

    await generateReport({
      jsonDir: reportDir,
      reportPath: reportDir,
      pageTitle: 'Playwright Cucumber Test Execution Report',
      reportName: `${suiteName} - ${browser}`,
      displayDuration: true,
      displayReportTime: true,
      customData: {
        projectName: 'AddressTestAmazon',
        testCycle: suiteName,
        browser,
        executionStartedAt: startedAt.toLocaleString(),
        executionFinishedAt: endedAt.toLocaleString(),
        totalExecutionTime: `${((endedAt.getTime() - startedAt.getTime()) / 1000).toFixed(2)} seconds`
      }
    });

    console.log(`HTML report: ${path.join(reportDir, 'index.html')}`);
  } catch (error) {
    console.error(`HTML report generation failed: ${error.message}`);
    process.exitCode = 1;
    return;
  }

  process.exitCode =
    result.status === 0 && !extentReportFailed ? 0 : result.status || 1;
}

run().catch((error) => {
  console.error(`Test execution/reporting failed: ${error.message}`);
  process.exitCode = 1;
});
