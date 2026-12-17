const fs = require('node:fs/promises');
const path = require('node:path');
const crypto = require('node:crypto');

function escapeHtml(value = '') {
  return String(value).replace(/[&<>"']/g, (character) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  }[character]));
}

function safeName(value) {
  return String(value || 'test')
    .replace(/[^a-z0-9_-]+/gi, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 90) || 'test';
}

function formatDuration(milliseconds) {
  const seconds = Math.max(0, Number(milliseconds) || 0) / 1000;
  if (seconds < 60) return `${seconds.toFixed(2)}s`;
  const minutes = Math.floor(seconds / 60);
  return `${minutes}m ${(seconds % 60).toFixed(1)}s`;
}

function testStatus(status) {
  if (status === 'passed') return 'PASSED';
  if (status === 'skipped') return 'SKIPPED';
  return 'FAILED';
}

function testDescription(test) {
  const annotation = (test.annotations || []).find(
    (item) => item.type === 'description' && item.description
  );
  return annotation?.description || test.title;
}

function errorDetails(errors = []) {
  return errors
    .filter(Boolean)
    .map((error) => ({
      message: error.message || String(error),
      stack: error.stack || '',
    }));
}

function dashboardHtml(data) {
  const { projectName, suiteName, generatedAt, browserInfo, duration, tests } = data;
  const passed = tests.filter((item) => item.status === 'PASSED').length;
  const failed = tests.filter((item) => item.status === 'FAILED').length;
  const skipped = tests.filter((item) => item.status === 'SKIPPED').length;
  const total = tests.length;
  const passRate = total ? ((passed / total) * 100).toFixed(1) : '0.0';
  const navigation = tests.map((item, index) =>
    `<a href="#test-${index}" class="nav-item"><span class="dot ${item.status.toLowerCase()}"></span>${escapeHtml(item.title)}</a>`
  ).join('');
  const cards = [
    ['Total Test Cases', total, 'blue'],
    ['Passed', passed, 'green'],
    ['Failed', failed, 'red'],
    ['Skipped', skipped, 'amber'],
    ['Pass Percentage', `${passRate}%`, 'blue'],
    ['Execution Duration', formatDuration(duration), 'blue'],
  ].map(([label, value, color]) =>
    `<div class="metric ${color}"><div class="metric-label">${label}</div><div class="metric-value">${value}</div></div>`
  ).join('');
  const entries = tests.map((item, index) => {
    const errors = item.errors.length
      ? `<details class="error-details"><summary>Failure details and stack trace</summary>${item.errors.map((error) => `<div class="error-block"><strong>${escapeHtml(error.message)}</strong>${error.stack ? `<pre>${escapeHtml(error.stack)}</pre>` : ''}</div>`).join('')}</details>`
      : '';
    const screenshots = item.screenshots.length
      ? `<div class="screenshots">${item.screenshots.map((shot) => `<a href="${escapeHtml(shot.href)}" target="_blank" rel="noopener"><img src="${escapeHtml(shot.href)}" alt="Failure screenshot for ${escapeHtml(item.title)}"><span>${escapeHtml(shot.name)}</span></a>`).join('')}</div>`
      : (item.status === 'FAILED' ? '<p class="no-screenshot">No failure screenshot was attached.</p>' : '');
    const attempts = item.attempts.length > 1
      ? `<div class="attempts">${item.attempts.map((attempt, attemptIndex) => `Attempt ${attemptIndex + 1}: ${escapeHtml(attempt.status)} (${escapeHtml(formatDuration(attempt.duration))})`).join(' · ')}</div>`
      : '';
    return `<article id="test-${index}" class="test-card" data-status="${item.status.toLowerCase()}"><header class="test-header"><div><div class="test-path">${escapeHtml(item.file)}${item.line ? `:${item.line}` : ''}</div><h2>${escapeHtml(item.title)}</h2><p class="description">${escapeHtml(item.description)}</p></div><span class="status ${item.status.toLowerCase()}">${item.status}</span></header><div class="test-meta"><span>Duration <strong>${escapeHtml(formatDuration(item.duration))}</strong></span><span>Browser <strong>${escapeHtml(item.browser)}</strong></span><span>Retry <strong>${item.retry + 1}</strong></span></div>${attempts}${errors}${screenshots}</article>`;
  }).join('');
  const emptyState = total ? '' : '<div class="empty">No Playwright tests were reported in this run.</div>';

  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escapeHtml(projectName)} — Extent Report</title>
<style>
:root{color-scheme:light;--ink:#172435;--muted:#66758a;--line:#e5eaf1;--canvas:#f4f7fb;--card:#fff;--navy:#121b27;--orange:#ff9900;--green:#16834d;--red:#c93636;--amber:#a86300;--blue:#326ee8;font-family:Inter,Segoe UI,Arial,sans-serif}*{box-sizing:border-box}html{scroll-behavior:smooth}body{margin:0;background:var(--canvas);color:var(--ink)}.layout{min-height:100vh;display:grid;grid-template-columns:245px minmax(0,1fr)}aside{position:sticky;top:0;height:100vh;overflow:auto;background:#fff;border-right:1px solid var(--line);padding:22px 14px}.brand{padding:8px 10px 20px;border-bottom:1px solid var(--line);margin-bottom:16px}.brand strong{display:block;font-size:17px}.brand small{display:block;color:var(--muted);margin-top:5px}.nav-title{margin:16px 10px 8px;color:#8390a2;font-size:10px;font-weight:700;letter-spacing:.12em;text-transform:uppercase}.nav-item{display:flex;gap:9px;align-items:flex-start;color:#3a4758;text-decoration:none;padding:9px 10px;border-radius:7px;font-size:12px;line-height:1.35}.nav-item:hover{background:#f1f5fb}.dot{flex:none;width:8px;height:8px;border-radius:50%;margin-top:3px}.dot.passed{background:var(--green)}.dot.failed{background:var(--red)}.dot.skipped{background:#d9911c}main{max-width:1460px;width:100%;margin:0 auto;padding:28px 34px 60px}.hero{display:flex;align-items:center;justify-content:space-between;gap:18px;background:var(--navy);color:#fff;border-radius:13px;padding:24px 27px}.hero h1{font-size:23px;margin:0 0 7px;color:var(--orange)}.hero p{margin:0;color:#d7dee8;font-size:13px}.hero-side{text-align:right;color:#d7dee8;font-size:12px;line-height:1.7}.metrics{display:grid;grid-template-columns:repeat(auto-fit,minmax(145px,1fr));gap:13px;margin:19px 0}.metric{background:var(--card);border:1px solid #edf0f5;border-left:4px solid var(--blue);border-radius:11px;padding:16px 17px;box-shadow:0 2px 7px #1724350b}.metric.green{border-left-color:#20a35a}.metric.red{border-left-color:#d93636}.metric.amber{border-left-color:#d88916}.metric-label{font-size:10px;color:var(--muted);text-transform:uppercase;letter-spacing:.055em}.metric-value{font-size:25px;font-weight:750;margin-top:7px}.toolbar{display:flex;gap:10px;align-items:center;margin:18px 0}.toolbar input,.toolbar select{border:1px solid #dbe2eb;border-radius:8px;background:#fff;padding:10px 12px;font:inherit;color:var(--ink)}.toolbar input{flex:1;min-width:150px}.results{display:grid;gap:13px}.test-card{background:#fff;border:1px solid var(--line);border-radius:12px;padding:19px;scroll-margin-top:15px;box-shadow:0 2px 8px #1724350a}.test-header{display:flex;justify-content:space-between;align-items:flex-start;gap:15px;border-bottom:1px solid var(--line);padding-bottom:13px}.test-path{font-size:11px;color:#77859a}.test-header h2{font-size:16px;margin:6px 0}.description{font-size:13px;color:#627084;margin:0}.status{border-radius:20px;padding:5px 10px;font-size:10px;font-weight:800;white-space:nowrap}.status.passed{color:#17683b;background:#dcf8e8}.status.failed{color:#a52020;background:#ffe2e2}.status.skipped{color:#805400;background:#fff0d8}.test-meta{display:flex;gap:24px;flex-wrap:wrap;padding:12px 0;color:var(--muted);font-size:12px}.test-meta strong{color:#303d4d;margin-left:4px}.attempts{padding:7px 0;color:#657286;font-size:12px}.error-details{border:1px solid #f2cccc;border-radius:8px;background:#fff8f8;margin:5px 0 13px;padding:10px 12px;color:#872626}.error-details summary{font-weight:700;cursor:pointer;font-size:13px}.error-block{margin-top:12px}.error-block pre{white-space:pre-wrap;overflow-wrap:anywhere;max-height:340px;overflow:auto;background:#fff;padding:10px;border-radius:6px;color:#6c2020;font:12px/1.5 Consolas,monospace}.screenshots{display:flex;gap:12px;flex-wrap:wrap;margin-top:12px}.screenshots a{display:block;width:min(340px,100%);color:#3a4a60;text-decoration:none;font-size:11px}.screenshots img{display:block;width:100%;max-height:230px;object-fit:cover;border:1px solid var(--line);border-radius:8px}.screenshots span{display:block;margin-top:5px}.no-screenshot{font-size:12px;color:var(--muted)}.empty{padding:24px;background:white;border-radius:10px;color:var(--muted);text-align:center}.hidden{display:none!important}@media(max-width:800px){.layout{grid-template-columns:1fr}aside{position:relative;height:auto;max-height:240px;border-right:0;border-bottom:1px solid var(--line)}.brand{padding-bottom:10px}.nav-title{margin-top:10px}.nav-item{display:inline-flex;max-width:100%;margin:2px}.hero{align-items:flex-start;flex-direction:column}.hero-side{text-align:left}main{padding:18px 14px 40px}}@media(max-width:520px){.hero{padding:19px}.hero h1{font-size:19px}.test-header{flex-direction:column}.test-meta{gap:10px}}
</style></head><body><div class="layout"><aside><div class="brand"><strong>Extent Report</strong><small>${escapeHtml(suiteName)}</small></div><div class="nav-title">Test navigation</div>${navigation}</aside><main><header class="hero"><div><h1>${escapeHtml(projectName)} — Execution Report</h1><p>${escapeHtml(suiteName)} · Generated ${escapeHtml(generatedAt)}</p></div><div class="hero-side"><div>Browser: <strong>${escapeHtml(browserInfo)}</strong></div><div>Pass rate: <strong>${passRate}%</strong></div><div>Duration: <strong>${escapeHtml(formatDuration(duration))}</strong></div></div></header><section class="metrics">${cards}</section><div class="toolbar"><input id="search" type="search" placeholder="Search test cases…" aria-label="Search test cases"><select id="status-filter" aria-label="Filter by status"><option value="all">All statuses</option><option value="passed">Passed</option><option value="failed">Failed</option><option value="skipped">Skipped</option></select></div><section class="results" id="results">${entries}${emptyState}</section></main></div><script>
const search=document.getElementById('search');const filter=document.getElementById('status-filter');const cards=[...document.querySelectorAll('.test-card')];function apply(){const query=search.value.toLowerCase();const status=filter.value;for(const card of cards){const matchText=card.innerText.toLowerCase().includes(query);const matchStatus=status==='all'||card.dataset.status===status;card.classList.toggle('hidden',!(matchText&&matchStatus));}}search.addEventListener('input',apply);filter.addEventListener('change',apply);
</script></body></html>`;
}

class ExtentReporter {
  constructor(options = {}) {
    this.projectName = options.projectName || 'Automation Project';
    this.suiteName = options.suiteName || 'Playwright Test Suite';
    this.outputDir = path.resolve(process.cwd(), options.outputDir || 'reports/extent-report');
    this.tests = new Map();
    this.runId = `${new Date().toISOString().replace(/[:.]/g, '-')}-${process.pid}-${crypto.randomUUID().slice(0, 8)}`;
  }

  onBegin(config, suite) {
    this.startedAt = new Date();
    this.startedClock = Date.now();
    this.expectedTestCount = suite.allTests().length;
    const browsers = [...new Set((config.projects || [])
      .map((project) => project.use?.browserName || project.use?.channel)
      .filter(Boolean))];
    this.browserInfo = browsers.length
      ? browsers.join(', ')
      : config.use?.browserName || config.use?.channel || process.env.BROWSER || 'Chromium (Playwright default)';
  }

  async onTestEnd(test, result) {
    const previous = this.tests.get(test.id);
    const attempt = {
      status: testStatus(result.status),
      duration: result.duration || 0,
      errors: errorDetails(result.errors),
    };
    const screenshots = await this.copyScreenshots(test, result);
    const project = typeof test.parent?.project === 'function'
      ? test.parent.project()
      : null;
    const latest = {
      id: test.id,
      title: test.titlePath().slice(1).join(' > '),
      description: testDescription(test),
      file: path.relative(process.cwd(), test.location.file).split(path.sep).join('/'),
      line: test.location.line,
      status: testStatus(result.status),
      duration: result.duration || 0,
      retry: result.retry || 0,
      browser: project?.use?.browserName || project?.use?.channel || this.browserInfo,
      errors: attempt.errors,
      screenshots,
      attempts: [...(previous?.attempts || []), attempt],
    };
    this.tests.set(test.id, latest);
  }

  async copyScreenshots(test, result) {
    const screenshots = [];
    const screenshotDir = path.join(this.outputDir, 'screenshots', this.runId);
    let attachmentIndex = 0;
    for (const attachment of result.attachments || []) {
      if (attachment.contentType !== 'image/png' && attachment.contentType !== 'image/jpeg') continue;
      attachmentIndex += 1;
      const extension = attachment.contentType === 'image/jpeg' ? '.jpg' : '.png';
      const fileName = `${safeName(test.id)}-retry-${result.retry || 0}-${attachmentIndex}-${safeName(attachment.name)}${extension}`;
      const destination = path.join(screenshotDir, fileName);
      try {
        await fs.mkdir(screenshotDir, { recursive: true });
        if (attachment.path) await fs.copyFile(attachment.path, destination);
        else if (attachment.body) await fs.writeFile(destination, attachment.body);
        else continue;
      } catch (error) {
        console.warn(`[ExtentReporter] Could not copy screenshot attachment: ${error.message}`);
        continue;
      }
      screenshots.push({
        name: attachment.name || `Screenshot ${attachmentIndex}`,
        href: path.relative(this.outputDir, destination).split(path.sep).join('/'),
      });
    }
    return screenshots;
  }

  async onEnd() {
    await fs.mkdir(this.outputDir, { recursive: true });
    const tests = [...this.tests.values()];
    const generatedAt = new Date().toLocaleString();
    const html = dashboardHtml({
      projectName: this.projectName,
      suiteName: this.suiteName,
      generatedAt,
      browserInfo: this.browserInfo,
      duration: Date.now() - this.startedClock,
      tests,
    });
    const reportFile = path.join(this.outputDir, `playwright-extent-${this.runId}.html`);
    await fs.writeFile(reportFile, html, 'utf8');
    console.log(`[ExtentReporter] Report: ${path.relative(process.cwd(), reportFile)}`);
    if (tests.length !== this.expectedTestCount) {
      console.warn(`[ExtentReporter] Reported ${tests.length} of ${this.expectedTestCount} discovered tests.`);
    }
  }
}

ExtentReporter.attachFailureScreenshot = async function attachFailureScreenshot(page, testInfo) {
  if (!page || page.isClosed()) return false;
  try {
    const screenshot = await page.screenshot({ fullPage: true, animations: 'disabled' });
    await testInfo.attach('failure-screenshot', {
      body: screenshot,
      contentType: 'image/png',
    });
    return true;
  } catch (error) {
    console.warn(`[ExtentReporter] Could not attach failure screenshot: ${error.message}`);
    return false;
  }
};

module.exports = ExtentReporter;
