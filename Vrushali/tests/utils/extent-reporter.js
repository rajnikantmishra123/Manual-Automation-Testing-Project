const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function toSafeJson(value) {
  return JSON.stringify(value)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
}

function createRunId() {
  const timestamp = new Date();
  const date = [
    timestamp.getFullYear(),
    String(timestamp.getMonth() + 1).padStart(2, '0'),
    String(timestamp.getDate()).padStart(2, '0'),
  ].join('');
  const time = [
    String(timestamp.getHours()).padStart(2, '0'),
    String(timestamp.getMinutes()).padStart(2, '0'),
    String(timestamp.getSeconds()).padStart(2, '0'),
    String(timestamp.getMilliseconds()).padStart(3, '0'),
  ].join('');
  return `${date}-${time}-${process.pid}`;
}

function formatDuration(milliseconds) {
  const seconds = Math.max(0, Math.round(milliseconds / 1000));
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const remainingSeconds = seconds % 60;
  if (hours > 0) {
    return `${hours}h ${minutes}m ${remainingSeconds}s`;
  }
  if (minutes > 0) {
    return `${minutes}m ${remainingSeconds}s`;
  }
  return `${remainingSeconds}s`;
}

function getTestStatus(test, result) {
  if (result.status === 'skipped') {
    return 'skipped';
  }
  return result.status === test.expectedStatus ? 'passed' : 'failed';
}

function getTestProject(test) {
  return test.parent?.project?.() || {};
}

function getBrowserLabel(test) {
  const project = getTestProject(test);
  const browserName = project.use?.browserName || 'unknown';
  const channel = project.use?.channel ? ` (${project.use.channel})` : '';
  return `${project.name || 'default'}: ${browserName}${channel}`;
}

function renderReport(report) {
  const encodedReport = toSafeJson(report);
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="color-scheme" content="dark">
  <title>${escapeHtml(report.projectName)} | Extent Report</title>
  <style>
    :root{font-family:Inter,"Segoe UI",Arial,sans-serif;color:#e8edf7;background:#0b1020;font-synthesis:none}
    *{box-sizing:border-box}body{margin:0;background:radial-gradient(ellipse at 12% 0%,#17254b 0,transparent 36%),#0b1020}
    .shell{max-width:1440px;margin:auto;padding:36px 28px 64px}.top{display:flex;justify-content:space-between;align-items:flex-start;gap:24px;margin-bottom:28px}
    .eyebrow{color:#8da7ff;text-transform:uppercase;letter-spacing:.14em;font-size:12px;font-weight:700}
    h1{font-size:clamp(28px,4vw,42px);letter-spacing:-.04em;margin:10px 0 8px}.subtitle,.meta{color:#9ba8c4}.meta{display:flex;gap:18px;flex-wrap:wrap;font-size:13px;margin-top:16px}
    .run-pill{border:1px solid #293555;background:#111a30;border-radius:999px;padding:10px 14px;color:#b8c5e0;font-size:12px;white-space:nowrap}
    .cards{display:grid;grid-template-columns:repeat(6,minmax(130px,1fr));gap:14px;margin:26px 0}
    .card,.panel{background:linear-gradient(145deg,#141d34,#101729);border:1px solid #25304a;border-radius:16px;box-shadow:0 12px 30px #03071355}
    .card{padding:18px}.card-label{color:#97a5c1;font-size:12px}.card-value{font-size:27px;font-weight:750;margin-top:10px;letter-spacing:-.03em}.card-hint{color:#7888a8;font-size:12px;margin-top:6px}
    .card.passed .card-value{color:#4adea0}.card.failed .card-value{color:#ff737f}.card.skipped .card-value{color:#f7c66a}
    .summary{display:grid;grid-template-columns:minmax(230px,1fr) 2fr;gap:14px;margin-bottom:20px}.panel{padding:22px}
    .panel h2{font-size:16px;margin:0 0 16px}.chart-area{display:flex;align-items:center;gap:20px}
    .donut{width:128px;height:128px;border-radius:50%;display:grid;place-items:center;flex:none;background:conic-gradient(#4adea0 var(--passed),#ff737f 0 var(--failed),#f7c66a 0)}
    .donut::after{content:attr(data-total);width:92px;height:92px;border-radius:50%;background:#121a2d;display:grid;place-items:center;color:#fff;font-size:25px;font-weight:750}
    .legend{display:grid;gap:10px;color:#b3bfd7;font-size:13px}.dot{display:inline-block;width:9px;height:9px;border-radius:50%;margin-right:8px}.dot.passed{background:#4adea0}.dot.failed{background:#ff737f}.dot.skipped{background:#f7c66a}
    .browsers{display:flex;gap:10px;flex-wrap:wrap}.browser{padding:10px 13px;border-radius:10px;background:#1a2540;border:1px solid #2a395d;color:#cbd6ee;font-size:13px}
    .toolbar{display:flex;gap:12px;align-items:center;justify-content:space-between;flex-wrap:wrap;margin:24px 0 14px}
    .filters{display:flex;gap:8px;flex-wrap:wrap}.filter{border:1px solid #2a3652;background:#111a2e;color:#aab8d4;border-radius:9px;padding:9px 13px;cursor:pointer;font:inherit;font-size:13px}
    .filter.active{background:#25365e;color:#fff;border-color:#5874bb}.search{min-width:min(100%,320px);background:#10182b;color:#eff4ff;border:1px solid #2a3652;border-radius:9px;padding:10px 13px;font:inherit}
    .results{display:grid;gap:10px}.test{background:#111a2d;border:1px solid #26314b;border-radius:13px;overflow:hidden}.test[hidden]{display:none}
    summary{list-style:none;display:grid;grid-template-columns:115px minmax(200px,1fr) 125px 100px;align-items:center;gap:12px;padding:16px 18px;cursor:pointer}
    summary::-webkit-details-marker{display:none}.test-name{font-weight:650;overflow-wrap:anywhere}.browser-name,.duration{color:#98a6c2;font-size:13px}
    .badge{width:max-content;border-radius:999px;padding:5px 10px;text-transform:uppercase;font-size:10px;font-weight:800;letter-spacing:.08em}
    .badge.passed{background:#103a31;color:#6be4ad}.badge.failed{background:#421e2a;color:#ff8792}.badge.skipped{background:#42371f;color:#ffd47a}
    .details{border-top:1px solid #26314b;padding:18px;display:grid;gap:16px;color:#c2cce0}.description{color:#9facc6;line-height:1.55}.error{white-space:pre-wrap;overflow-wrap:anywhere;background:#0a1020;border:1px solid #3c2b43;border-radius:10px;padding:14px;color:#ffb6bc;font:12px/1.55 Consolas,monospace;max-height:360px;overflow:auto}
    .shots{display:flex;gap:14px;flex-wrap:wrap}.shot{max-width:min(100%,360px);border:1px solid #33405c;border-radius:10px;overflow:hidden;background:#0b1120}.shot img{display:block;width:100%;height:auto}.shot a{display:block;padding:9px 11px;color:#a9c1ff;font-size:12px;text-decoration:none}
    .empty{color:#91a0bd;text-align:center;padding:40px 18px}.footer{margin-top:24px;color:#71809e;font-size:12px}
    @media(max-width:1050px){.cards{grid-template-columns:repeat(3,1fr)}}
    @media(max-width:680px){.shell{padding:24px 14px 42px}.top{display:block}.run-pill{display:inline-block;margin-top:16px}.cards{grid-template-columns:repeat(2,1fr)}.summary{grid-template-columns:1fr}summary{grid-template-columns:1fr auto;gap:9px}.browser-name{grid-column:1}.duration{grid-column:2;grid-row:1}.test-name{grid-column:1/-1;grid-row:2}.badge{grid-column:1;grid-row:1}.duration{grid-row:1;justify-self:end}}
  </style>
</head>
<body>
  <main class="shell">
    <header class="top">
      <div>
        <div class="eyebrow">Automation execution report</div>
        <h1>${escapeHtml(report.projectName)}</h1>
        <div class="subtitle">${escapeHtml(report.suiteName)}</div>
        <div class="meta"><span>Executed: ${escapeHtml(report.executedAt)}</span><span>Duration: ${escapeHtml(formatDuration(report.duration))}</span><span>Run ID: ${escapeHtml(report.runId)}</span></div>
      </div>
      <div class="run-pill">Playwright · ${escapeHtml(report.browsers.join(', ') || 'No browser runs')}</div>
    </header>
    <section class="cards" aria-label="Execution summary">
      <article class="card"><div class="card-label">Total test cases</div><div class="card-value" id="total">0</div><div class="card-hint">Unique test cases in this run</div></article>
      <article class="card passed"><div class="card-label">Passed</div><div class="card-value" id="passed">0</div><div class="card-hint">Expected outcomes met</div></article>
      <article class="card failed"><div class="card-label">Failed</div><div class="card-value" id="failed">0</div><div class="card-hint">Unexpected outcomes</div></article>
      <article class="card skipped"><div class="card-label">Skipped</div><div class="card-value" id="skipped">0</div><div class="card-hint">Not executed by Playwright</div></article>
      <article class="card"><div class="card-label">Pass percentage</div><div class="card-value" id="pass-rate">0%</div><div class="card-hint">Passed / total cases</div></article>
      <article class="card"><div class="card-label">Run duration</div><div class="card-value" id="run-duration">0s</div><div class="card-hint">Total execution time</div></article>
    </section>
    <section class="summary">
      <article class="panel"><h2>Outcome distribution</h2><div class="chart-area"><div class="donut" id="donut" data-total="0"></div><div class="legend"><span><i class="dot passed"></i><span id="legend-passed">0</span> passed</span><span><i class="dot failed"></i><span id="legend-failed">0</span> failed</span><span><i class="dot skipped"></i><span id="legend-skipped">0</span> skipped</span></div></div></article>
      <article class="panel"><h2>Browser coverage</h2><div class="browsers" id="browsers"></div></article>
    </section>
    <div class="toolbar">
      <nav class="filters" aria-label="Filter test cases">
        <button class="filter active" data-filter="all">All</button><button class="filter" data-filter="passed">Passed</button><button class="filter" data-filter="failed">Failed</button><button class="filter" data-filter="skipped">Skipped</button>
      </nav>
      <input class="search" id="search" type="search" placeholder="Search test cases..." aria-label="Search test cases">
    </div>
    <section class="results" id="results" aria-live="polite"></section>
    <div class="footer">Generated by the Vrushali Playwright Extent reporter. Previous run reports are preserved.</div>
  </main>
  <script id="report-data" type="application/json">${encodedReport}</script>
  <script>
    (() => {
      const report = JSON.parse(document.getElementById('report-data').textContent);
      const counts = report.tests.reduce((summary, test) => {
        summary[test.status] = (summary[test.status] || 0) + 1;
        return summary;
      }, { passed: 0, failed: 0, skipped: 0 });
      const total = report.tests.length;
      const passRate = total ? (counts.passed / total * 100) : 0;
      const formatDuration = (milliseconds) => {
        const seconds = Math.max(0, Math.round(milliseconds / 1000));
        const hours = Math.floor(seconds / 3600);
        const minutes = Math.floor((seconds % 3600) / 60);
        const rest = seconds % 60;
        return hours ? hours + 'h ' + minutes + 'm ' + rest + 's'
          : minutes ? minutes + 'm ' + rest + 's' : rest + 's';
      };
      const escapeHtml = (value) => String(value ?? '')
        .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
      document.getElementById('total').textContent = total;
      document.getElementById('passed').textContent = counts.passed;
      document.getElementById('failed').textContent = counts.failed;
      document.getElementById('skipped').textContent = counts.skipped;
      document.getElementById('pass-rate').textContent = passRate.toFixed(1) + '%';
      document.getElementById('run-duration').textContent = formatDuration(report.duration);
      document.getElementById('legend-passed').textContent = counts.passed;
      document.getElementById('legend-failed').textContent = counts.failed;
      document.getElementById('legend-skipped').textContent = counts.skipped;
      const donut = document.getElementById('donut');
      donut.dataset.total = total;
      const passedEnd = total ? counts.passed / total * 100 : 0;
      const failedEnd = total ? (counts.passed + counts.failed) / total * 100 : 0;
      donut.style.setProperty('--passed', passedEnd + '%');
      donut.style.setProperty('--failed', failedEnd + '%');
      document.getElementById('browsers').innerHTML = report.browsers.length
        ? report.browsers.map((browser) => '<span class="browser">' + escapeHtml(browser) + '</span>').join('')
        : '<span class="browser">No browser data</span>';
      const results = document.getElementById('results');
      if (!total) {
        results.innerHTML = '<div class="panel empty">No tests were collected for this run.</div>';
      } else {
        results.innerHTML = report.tests.map((test) => {
          const errors = test.errors.map((error) =>
            '<pre class="error">' + escapeHtml(error) + '</pre>'
          ).join('');
          const screenshots = test.screenshots.map((screenshot) =>
            '<figure class="shot"><a href="' + escapeHtml(screenshot.path) + '" target="_blank" rel="noopener"><img src="' + escapeHtml(screenshot.path) + '" alt="Failure screenshot for ' + escapeHtml(test.name) + '"></a><a href="' + escapeHtml(screenshot.path) + '" target="_blank" rel="noopener">Open failure screenshot</a></figure>'
          ).join('');
          const reason = test.status === 'skipped' && test.skipReason
            ? '<div class="description">Skip reason: ' + escapeHtml(test.skipReason) + '</div>' : '';
          return '<details class="test" data-status="' + escapeHtml(test.status) + '" data-search="' + escapeHtml((test.name + ' ' + test.description + ' ' + test.browser).toLowerCase()) + '"><summary><span class="badge ' + escapeHtml(test.status) + '">' + escapeHtml(test.status) + '</span><span class="test-name">' + escapeHtml(test.name) + '</span><span class="browser-name">' + escapeHtml(test.browser) + '</span><span class="duration">' + escapeHtml(formatDuration(test.duration)) + '</span></summary><div class="details"><div class="description">' + escapeHtml(test.description) + '</div>' + reason + errors + (screenshots ? '<div class="shots">' + screenshots + '</div>' : '') + '</div></details>';
        }).join('');
      }
      let activeFilter = 'all';
      const applyFilters = () => {
        const query = document.getElementById('search').value.toLowerCase().trim();
        document.querySelectorAll('.test').forEach((test) => {
          const matchesFilter = activeFilter === 'all' || test.dataset.status === activeFilter;
          test.hidden = !matchesFilter || !test.dataset.search.includes(query);
        });
      };
      document.querySelectorAll('.filter').forEach((button) => {
        button.addEventListener('click', () => {
          activeFilter = button.dataset.filter;
          document.querySelectorAll('.filter').forEach((item) => item.classList.toggle('active', item === button));
          applyFilters();
        });
      });
      document.getElementById('search').addEventListener('input', applyFilters);
    })();
  </script>
</body>
</html>`;
}

class ExtentReporter {
  constructor(options = {}) {
    this.projectName = options.projectName || 'Vrushali Automation Project';
    this.suiteName = options.suiteName || 'Playwright Automation Suite';
    this.outputDir = path.resolve(
      options.outputDir || path.join(process.cwd(), 'reports', 'extent-report')
    );
    this.runId = createRunId();
    this.tests = new Map();
    this.browsers = new Set();
    this.startedAt = null;
    this.executedAt = null;
  }

  onBegin(config, suite) {
    this.startedAt = Date.now();
    this.executedAt = new Date(this.startedAt).toLocaleString();
    for (const project of config.projects) {
      const browserName = project.use.browserName || 'unknown';
      const channel = project.use.channel ? ` (${project.use.channel})` : '';
      this.browsers.add(`${project.name}: ${browserName}${channel}`);
    }

    this.scheduledTests = suite.allTests();
  }

  async onTestEnd(test, result) {
    const status = getTestStatus(test, result);
    const testHash = crypto.createHash('sha1').update(test.id).digest('hex').slice(0, 10);
    const screenshots = [];

    if (status === 'failed') {
      const screenshotAttachments = result.attachments.filter((attachment) =>
        attachment.contentType === 'image/png'
        || attachment.mediaType === 'image/png'
        || /screenshot/i.test(attachment.name || '')
      );

      for (let index = 0; index < screenshotAttachments.length; index += 1) {
        const attachment = screenshotAttachments[index];
        const filename = `${testHash}-${index + 1}.png`;
        const screenshotDir = path.join(this.outputDir, 'assets', this.runId);
        const screenshotPath = path.join(screenshotDir, filename);
        await fs.promises.mkdir(screenshotDir, { recursive: true });

        if (attachment.path) {
          await fs.promises.copyFile(attachment.path, screenshotPath);
        } else if (attachment.body) {
          await fs.promises.writeFile(screenshotPath, attachment.body);
        } else {
          continue;
        }

        screenshots.push({
          path: path.relative(this.outputDir, screenshotPath).split(path.sep).join('/'),
        });
      }
    }

    const errors = (result.errors || []).map((error) =>
      [error.message, error.stack].filter(Boolean).join('\n\n')
    );
    const descriptionAnnotation = test.annotations.find(
      (annotation) => annotation.type === 'description'
    );
    this.tests.set(test.id, {
      id: test.id,
      name: test.titlePath().join(' › '),
      description: descriptionAnnotation?.description || test.titlePath().join(' › '),
      browser: getBrowserLabel(test),
      status,
      duration: result.duration,
      errors,
      screenshots,
      skipReason: result.status === 'skipped'
        ? (test.annotations.find((annotation) => annotation.type === 'skip')?.description || '')
        : '',
    });
  }

  async onEnd() {
    if (this.tests.size === 0) {
      return;
    }

    const completedTests = new Set(this.tests.keys());
    for (const test of this.scheduledTests || []) {
      if (!completedTests.has(test.id)) {
        this.tests.set(test.id, {
          id: test.id,
          name: test.titlePath().join(' › '),
          description: test.titlePath().join(' › '),
          browser: getBrowserLabel(test),
          status: 'skipped',
          duration: 0,
          errors: [],
          screenshots: [],
          skipReason: 'Test did not start before the run ended.',
        });
      }
    }

    const reportPath = path.join(
      this.outputDir,
      `extent-report-${this.runId}.html`
    );
    const report = {
      projectName: this.projectName,
      suiteName: this.suiteName,
      runId: this.runId,
      executedAt: this.executedAt || new Date().toLocaleString(),
      duration: this.startedAt ? Date.now() - this.startedAt : 0,
      browsers: [...this.browsers].sort(),
      tests: [...this.tests.values()].sort((first, second) =>
        first.name.localeCompare(second.name)
      ),
    };

    await fs.promises.mkdir(this.outputDir, { recursive: true });
    await fs.promises.writeFile(reportPath, renderReport(report), 'utf8');
    console.log(`Extent report generated: ${reportPath}`);
  }
}

module.exports = ExtentReporter;
