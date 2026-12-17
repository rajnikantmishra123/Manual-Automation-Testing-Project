const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { JsonFormatter } = require('@cucumber/cucumber');
const reporter = require('cucumber-html-reporter');

function pad2(value) {
  return String(value).padStart(2, '0');
}

function formatTimestamp(date) {
  const yyyy = date.getFullYear();
  const mm = pad2(date.getMonth() + 1);
  const dd = pad2(date.getDate());
  const hh = pad2(date.getHours());
  const min = pad2(date.getMinutes());
  const ss = pad2(date.getSeconds());
  return `${yyyy}-${mm}-${dd}_${hh}-${min}-${ss}`;
}

function formatDuration(ms) {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000));
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  if (hours > 0) return `${hours}h ${minutes}m ${seconds}s`;
  if (minutes > 0) return `${minutes}m ${seconds}s`;
  return `${(ms / 1000).toFixed(2)}s`;
}

/**
 * Custom Cucumber Formatter that captures JSON execution output and automatically
 * generates a timestamped Bootstrap HTML Dashboard report in the reports folder.
 */
class HtmlReportFormatter extends JsonFormatter {
  constructor(options) {
    super(options);
    const parsedOptions = options.parsedArgvOptions || {};
    this.reportDir = parsedOptions.htmlReportDir || 'reports';
    this.reportPrefix = parsedOptions.htmlReportPrefix || 'test-execution-report';
    this.reportTitle = parsedOptions.htmlReportTitle || 'Amazon Playwright Cucumber Test Report';
    this.startedAt = new Date();
    this.startMs = Date.now();
    this.browserName = process.env.CUCUMBER_REPORT_SUFFIX || process.env.BROWSER || 'chromium';
    this._jsonBuffer = '';

    // Capture JsonFormatter output in memory instead of printing raw JSON to stdout
    this.log = (chunk) => {
      this._jsonBuffer += chunk;
    };
  }

  async finished() {
    const timestamp = formatTimestamp(this.startedAt);
    const absReportDir = path.resolve(this.cwd, this.reportDir);
    const jsonDir = path.join(absReportDir, 'json');
    fs.mkdirSync(jsonDir, { recursive: true });

    const baseName = `${this.reportPrefix}-${timestamp}`;
    const jsonFilePath = path.join(jsonDir, `${baseName}.json`);
    const htmlFilePath = path.join(absReportDir, `${baseName}.html`);

    let features = [];
    try {
      features = JSON.parse(this._jsonBuffer || '[]');
    } catch {
      features = [];
    }

    fs.writeFileSync(jsonFilePath, JSON.stringify(features, null, 2), 'utf8');

    if (Array.isArray(features) && features.length > 0) {
      reporter.generate({
        theme: 'bootstrap',
        jsonFile: jsonFilePath,
        output: htmlFilePath,
        reportSuiteAsScenarios: true,
        scenarioTimestamp: true,
        launchReport: false,
        storeScreenshots: false,
        name: this.reportTitle,
        brandTitle: 'Test Execution Report',
        metadata: {
          'Execution Date & Time': this.startedAt.toLocaleString(),
          'Execution Duration': formatDuration(Date.now() - this.startMs),
          Browser: this.browserName,
          Platform: `${os.platform()} ${os.release()}`,
          'Node.js': process.version,
        },
      });
      console.log(`[HTML Report] Generated: ${htmlFilePath}`);
    }

    await super.finished();
  }
}

module.exports = HtmlReportFormatter;
