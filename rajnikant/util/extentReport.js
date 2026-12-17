const fs = require('fs');
const path = require('path');

const REPORT_DIR = path.join(__dirname, '..', 'reports', 'extent-report');

function safeFilePart(value) {
  return String(value).replace(/[^a-zA-Z0-9_-]/g, '_');
}

function createReportPaths(suiteName, browserName, startedAt) {
  fs.mkdirSync(REPORT_DIR, { recursive: true });

  const timestamp = startedAt.toISOString().replace(/[-:.]/g, '');
  const runName = `${safeFilePart(suiteName)}-${safeFilePart(browserName)}-${timestamp}-${process.pid}`;

  return {
    sparkReportPath: path.join(REPORT_DIR, `ExtentSpark-${runName}.html`),
    customReportPath: path.join(REPORT_DIR, `ExtentReport-${runName}.html`)
  };
}

function getExtentFormatter() {
  const outputPath = process.env.EXTENT_SPARK_REPORT;
  return outputPath ? `cucumber-js-extent:"${outputPath}"` : null;
}

function escapeHtml(value) {
  return String(value === undefined || value === null ? '' : value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function getStepAttachments(step) {
  const oldFormat = (step.embeddings || []).map((embedding) => ({
    mediaType: embedding.mime_type || embedding.mediaType,
    body: embedding.data || embedding.body,
    encoding: embedding.contentEncoding
  }));
  const currentFormat = (step.attachments || []).map((attachment) => ({
    mediaType: attachment.mediaType || attachment.mime_type,
    body: attachment.body || attachment.data,
    encoding: attachment.contentEncoding
  }));

  return oldFormat.concat(currentFormat);
}

function getScreenshotData(steps) {
  for (const step of steps) {
    for (const attachment of getStepAttachments(step)) {
      const mediaType = attachment.mediaType || '';
      if (!/^image\/(png|jpe?g|gif|webp)$/i.test(mediaType)) continue;

      let body = String(attachment.body || '').trim();
      const dataUrlMatch = body.match(/^data:image\/[^;]+;base64,(.+)$/i);
      if (dataUrlMatch) body = dataUrlMatch[1];
      body = body.replace(/\s/g, '');

      if (/^[A-Za-z0-9+/]+={0,2}$/.test(body)) {
        return { mediaType, body };
      }
    }
  }

  return null;
}

function getScenarioStatus(steps) {
  const statuses = steps
    .map((step) => String((step.result || {}).status || '').toLowerCase())
    .filter(Boolean);

  if (statuses.some((status) => ['failed', 'undefined', 'ambiguous', 'pending'].includes(status))) {
    return 'Failed';
  }
  const scenarioStatuses = steps
    .filter((step) => !step.hidden)
    .map((step) => String((step.result || {}).status || '').toLowerCase())
    .filter(Boolean);

  if (scenarioStatuses.length && scenarioStatuses.every((status) => status === 'passed')) {
    return 'Passed';
  }
  return 'Skipped';
}

function getScenarioError(steps) {
  return steps
    .filter((step) => {
      const status = String((step.result || {}).status || '').toLowerCase();
      return ['failed', 'undefined', 'ambiguous', 'pending'].includes(status);
    })
    .map((step) => {
      const result = step.result || {};
      return result.error_message || result.message || result.exception?.stackTrace ||
        result.exception?.message || '';
    })
    .filter(Boolean)
    .join('\n\n');
}

function getDurationMs(steps) {
  const nanoseconds = steps.reduce((total, step) => {
    const duration = Number((step.result || {}).duration || 0);
    return total + (Number.isFinite(duration) ? duration : 0);
  }, 0);

  return nanoseconds / 1000000;
}

function formatDuration(milliseconds) {
  if (milliseconds < 1000) return `${Math.max(0, Math.round(milliseconds))} ms`;
  if (milliseconds < 60000) return `${(milliseconds / 1000).toFixed(2)} sec`;

  const minutes = Math.floor(milliseconds / 60000);
  const seconds = Math.floor((milliseconds % 60000) / 1000);
  return `${minutes} min ${seconds} sec`;
}

function flattenCucumberResults(jsonFiles) {
  const scenarios = [];

  for (const jsonFile of jsonFiles) {
    const features = JSON.parse(fs.readFileSync(jsonFile, 'utf8'));
    for (const feature of features) {
      for (const element of feature.elements || []) {
        if (element.type && element.type !== 'scenario') continue;

        const steps = element.steps || [];
        scenarios.push({
          featureName: feature.name || '',
          featureDescription: (feature.description || '').trim(),
          name: element.name || 'Unnamed scenario',
          tags: (element.tags || []).map((tag) => tag.name).filter(Boolean),
          steps,
          status: getScenarioStatus(steps),
          durationMs: getDurationMs(steps),
          error: getScenarioError(steps),
          screenshot: getScenarioStatus(steps) === 'Failed' ? getScreenshotData(steps) : null
        });
      }
    }
  }

  return scenarios;
}

function renderScenario(scenario, index) {
  const id = `test-${index + 1}`;
  const steps = scenario.steps
    .filter((step) => !step.hidden)
    .map((step) => {
      const result = step.result || {};
      const stepStatus = String(result.status || 'skipped').toLowerCase();
      const label = `${step.keyword || ''}${step.name || ''}`.trim();

      return `<li class="step-item step-${escapeHtml(stepStatus)}"><span class="step-status">${escapeHtml(stepStatus)}</span><span>${escapeHtml(label)}</span></li>`;
    })
    .join('');
  const scenarioDescription = scenario.steps
      .filter((step) => !step.hidden && step.name)
      .map((step) => `${step.keyword || ''}${step.name}`.trim())
      .join('; ');
  const description = [scenario.featureDescription, scenarioDescription]
    .filter(Boolean)
    .join('\n');
  const tags = scenario.tags
    .map((tag) => `<span class="tag">${escapeHtml(tag)}</span>`)
    .join('');
  const screenshot = scenario.screenshot
    ? `<details class="screenshot-details"><summary>Failure screenshot</summary><a href="data:${escapeHtml(scenario.screenshot.mediaType)};base64,${scenario.screenshot.body}" target="_blank" rel="noopener"><img src="data:${escapeHtml(scenario.screenshot.mediaType)};base64,${scenario.screenshot.body}" alt="Screenshot for ${escapeHtml(scenario.name)}"></a></details>`
    : '';
  const errorSummary = scenario.error
    ? `<details class="error-details"><summary>Full error and stack trace</summary><pre>${escapeHtml(scenario.error)}</pre></details>`
    : '';

  return `<article class="test-card status-${scenario.status.toLowerCase()}" id="${id}" data-status="${scenario.status.toLowerCase()}" data-search="${escapeHtml(`${scenario.name} ${scenario.featureName} ${scenario.tags.join(' ')}`.toLowerCase())}">
    <div class="test-card-heading">
      <div><p class="eyebrow">${escapeHtml(scenario.featureName)}</p><h2>${escapeHtml(scenario.name)}</h2></div>
      <span class="status-pill">${scenario.status}</span>
    </div>
    <div class="test-meta"><span>${formatDuration(scenario.durationMs)}</span>${tags}</div>
    <section class="description"><h3>Test case description</h3><p>${escapeHtml(description || 'No feature description provided.')}</p></section>
    <details class="steps-details"><summary>Execution steps (${scenario.steps.filter((step) => !step.hidden).length})</summary><ol>${steps || '<li>No step results were recorded.</li>'}</ol></details>
    ${errorSummary}${screenshot}
  </article>`;
}

function buildHtml({ scenarios, suiteName, browserName, startedAt, endedAt, projectName }) {
  const counts = scenarios.reduce(
    (total, scenario) => {
      total[scenario.status] += 1;
      return total;
    },
    { Passed: 0, Failed: 0, Skipped: 0 }
  );
  const total = scenarios.length;
  const passPercentage = total ? ((counts.Passed / total) * 100).toFixed(1) : '0.0';
  const durationMs = endedAt.getTime() - startedAt.getTime();
  const timestamp = startedAt.toLocaleString();
  const cases = scenarios.map(renderScenario).join('\n');
  const navigation = scenarios
    .map(
      (scenario, index) =>
        `<a href="#test-${index + 1}" class="nav-test nav-${scenario.status.toLowerCase()}"><span>${scenario.status}</span>${escapeHtml(scenario.name)}</a>`
    )
    .join('\n');
  const safeSuiteName = escapeHtml(suiteName);

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="color-scheme" content="light">
  <title>${escapeHtml(projectName)} | Extent Test Report</title>
  <style>
    :root{font-family:Inter,"Segoe UI",Arial,sans-serif;color:#17233b;background:#f3f6fb;font-synthesis:none;text-rendering:optimizeLegibility}
    *{box-sizing:border-box}body{margin:0}.topbar{background:#101b32;color:#fff;padding:26px clamp(20px,5vw,68px);display:flex;justify-content:space-between;align-items:center;gap:24px}
    .brand{font-size:13px;font-weight:700;letter-spacing:.13em;text-transform:uppercase;color:#9eb3d6}.topbar h1{font-size:26px;margin:9px 0 5px}.topbar p{margin:0;color:#c1cde0}
    .suite-badge{border:1px solid #53627a;border-radius:20px;padding:8px 14px;white-space:nowrap;color:#dce7f8;font-size:13px}
    .layout{display:grid;grid-template-columns:270px minmax(0,1fr);max-width:1600px;margin:auto;min-height:calc(100vh - 128px)}
    aside{background:#fff;border-right:1px solid #e1e7f0;padding:24px 16px;position:sticky;top:0;height:calc(100vh - 0px);overflow:auto}
    aside h2{font-size:12px;color:#71809a;letter-spacing:.1em;text-transform:uppercase;margin:0 10px 12px}.nav-test{display:block;color:#33415c;text-decoration:none;padding:10px;border-radius:8px;font-size:12px;line-height:1.45;margin:3px 0}
    .nav-test:hover{background:#f1f5fb}.nav-test span{font-size:9px;display:inline-block;margin-right:6px;text-transform:uppercase;font-weight:800}.nav-passed span{color:#16845b}.nav-failed span{color:#c33743}.nav-skipped span{color:#7d8798}
    main{padding:30px clamp(18px,4vw,54px);min-width:0}.run-info{display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap;margin-bottom:20px;color:#65728a;font-size:13px}.summary-grid{display:grid;grid-template-columns:repeat(6,minmax(120px,1fr));gap:12px;margin-bottom:28px}
    .summary-card{background:#fff;border:1px solid #e4e9f1;border-radius:12px;padding:17px 18px;box-shadow:0 4px 14px rgba(27,45,79,.04)}.summary-card span{font-size:11px;text-transform:uppercase;letter-spacing:.06em;color:#72809a;font-weight:700}.summary-card strong{display:block;font-size:27px;margin-top:8px;color:#182641}
    .summary-card.passed{border-top:3px solid #18a36e}.summary-card.failed{border-top:3px solid #d94750}.summary-card.skipped{border-top:3px solid #99a2b1}.summary-card.rate{border-top:3px solid #557be8}
    .results-heading{display:flex;justify-content:space-between;align-items:center;gap:15px;margin-bottom:14px}.results-heading h2{font-size:19px;margin:0}.controls{display:flex;gap:7px;flex-wrap:wrap}
    .filter{background:#fff;border:1px solid #dce3ed;border-radius:20px;padding:8px 12px;color:#52617a;cursor:pointer;font-size:12px}.filter.active{background:#1b3156;color:#fff;border-color:#1b3156}
    #search{border:1px solid #dce3ed;border-radius:8px;padding:9px 12px;min-width:190px;font-size:13px}
    .test-card{background:#fff;border:1px solid #e2e8f0;border-left:4px solid #99a2b1;border-radius:12px;padding:20px 22px;margin:12px 0;box-shadow:0 4px 14px rgba(27,45,79,.035);scroll-margin-top:16px}
    .test-card.status-passed{border-left-color:#18a36e}.test-card.status-failed{border-left-color:#d94750}.test-card.status-skipped{border-left-color:#99a2b1}
    .test-card-heading{display:flex;justify-content:space-between;align-items:flex-start;gap:18px}.eyebrow{font-size:11px;color:#75829a;text-transform:uppercase;letter-spacing:.07em;margin:0 0 6px}.test-card h2{font-size:16px;line-height:1.45;margin:0;color:#1b2943}
    .status-pill{font-weight:800;text-transform:uppercase;font-size:10px;letter-spacing:.06em;border-radius:20px;padding:7px 10px;white-space:nowrap;background:#e6f6ef;color:#13794e}.status-failed .status-pill{background:#ffebed;color:#b52f3b}.status-skipped .status-pill{background:#eef1f5;color:#687387}
    .test-meta{display:flex;align-items:center;gap:7px;flex-wrap:wrap;margin-top:12px;color:#69768d;font-size:12px}.tag{padding:4px 8px;background:#f0f3f8;border-radius:12px;color:#53617a}
    .description{border-top:1px solid #edf0f5;margin-top:16px;padding-top:12px}.description h3{margin:0 0 5px;color:#66748b;font-size:11px;text-transform:uppercase;letter-spacing:.07em}.description p{margin:0;color:#37445a;font-size:13px;line-height:1.6;white-space:pre-wrap}
    details{margin-top:12px;border-top:1px solid #edf0f5;padding-top:11px}summary{cursor:pointer;color:#34435e;font-weight:650;font-size:12px}details ol{padding-left:22px;margin:10px 0 0}.step-item{padding:7px 9px;margin:5px 0;border-radius:6px;background:#f6f8fb;color:#43516a;font-size:12px;line-height:1.45}.step-status{display:inline-block;min-width:60px;margin-right:7px;text-transform:uppercase;font-size:9px;font-weight:800;color:#68768c}.step-passed .step-status{color:#16845b}.step-failed .step-status,.step-undefined .step-status,.step-ambiguous .step-status{color:#c33743}
    pre{white-space:pre-wrap;overflow-wrap:anywhere;max-height:360px;overflow:auto;background:#fff3f3;border:1px solid #f6d5d8;border-radius:7px;padding:12px;color:#762d35;font-size:11px;line-height:1.5}.screenshot-details img{display:block;max-width:min(100%,760px);max-height:560px;object-fit:contain;object-position:top left;margin-top:12px;border:1px solid #dce3ed;border-radius:8px}
    .empty{color:#7a879b;background:#fff;border:1px dashed #cbd4e1;padding:30px;border-radius:10px;text-align:center}.footer{text-align:center;color:#8a95a8;font-size:11px;padding:18px}
    @media(max-width:1100px){.summary-grid{grid-template-columns:repeat(3,minmax(130px,1fr))}}@media(max-width:760px){.layout{grid-template-columns:1fr}aside{position:static;height:auto;max-height:240px;border-right:0;border-bottom:1px solid #e1e7f0}.topbar{align-items:flex-start;flex-direction:column}.summary-grid{grid-template-columns:repeat(2,minmax(120px,1fr))}.results-heading{align-items:flex-start;flex-direction:column}#search{width:100%}}
  </style>
</head>
<body>
  <header class="topbar"><div><div class="brand">Extent Reports | Automation Quality</div><h1>${escapeHtml(projectName)}</h1><p>${escapeHtml(browserName)} browser execution</p></div><div class="suite-badge">Suite: ${safeSuiteName}</div></header>
  <div class="layout">
    <aside><h2>Test case navigation</h2>${navigation || '<p class="empty">No scenarios were reported.</p>'}</aside>
    <main>
      <div class="run-info"><span>Execution started: ${escapeHtml(timestamp)}</span><span>Browser: ${escapeHtml(browserName)}</span></div>
      <section class="summary-grid" aria-label="Execution summary">
        <div class="summary-card"><span>Total test cases</span><strong>${total}</strong></div>
        <div class="summary-card passed"><span>Passed</span><strong>${counts.Passed}</strong></div>
        <div class="summary-card failed"><span>Failed</span><strong>${counts.Failed}</strong></div>
        <div class="summary-card skipped"><span>Skipped</span><strong>${counts.Skipped}</strong></div>
        <div class="summary-card rate"><span>Pass percentage</span><strong>${passPercentage}%</strong></div>
        <div class="summary-card"><span>Total duration</span><strong>${formatDuration(durationMs)}</strong></div>
      </section>
      <div class="results-heading"><h2>Test results</h2><div class="controls">
        <button type="button" class="filter active" data-filter="all">All (${total})</button>
        <button type="button" class="filter" data-filter="passed">Passed (${counts.Passed})</button>
        <button type="button" class="filter" data-filter="failed">Failed (${counts.Failed})</button>
        <button type="button" class="filter" data-filter="skipped">Skipped (${counts.Skipped})</button>
        <input id="search" type="search" placeholder="Search test cases" aria-label="Search test cases">
      </div></div>
      <section id="test-results">${cases || '<p class="empty">No test cases were found in the Cucumber results.</p>'}</section>
    </main>
  </div>
  <div class="footer">Generated from Cucumber.js execution results · ${escapeHtml(endedAt.toLocaleString())}</div>
  <script>
    (function(){
      var selected = 'all';
      var search = document.getElementById('search');
      var buttons = Array.prototype.slice.call(document.querySelectorAll('.filter'));
      function update(){
        var term = search.value.toLowerCase();
        document.querySelectorAll('.test-card').forEach(function(card){
          var statusMatch = selected === 'all' || card.dataset.status === selected;
          var searchMatch = !term || card.dataset.search.indexOf(term) !== -1;
          card.hidden = !(statusMatch && searchMatch);
        });
      }
      buttons.forEach(function(button){
        button.addEventListener('click', function(){
          selected = button.dataset.filter;
          buttons.forEach(function(item){ item.classList.toggle('active', item === button); });
          update();
        });
      });
      search.addEventListener('input', update);
    })();
  </script>
</body>
</html>`;
}

function generateExtentReport({ jsonFiles, paths, suiteName, browserName, startedAt, endedAt }) {
  const scenarios = flattenCucumberResults(jsonFiles);
  const html = buildHtml({
    scenarios,
    suiteName,
    browserName,
    startedAt,
    endedAt,
    projectName: 'AddressTestAmazon'
  });

  fs.writeFileSync(paths.customReportPath, html, 'utf8');

  return {
    customReportPath: paths.customReportPath,
    sparkReportPath: paths.sparkReportPath,
    sparkReportGenerated:
      fs.existsSync(paths.sparkReportPath) &&
      fs.statSync(paths.sparkReportPath).size > 0,
    scenarioCount: scenarios.length
  };
}

module.exports = {
  createReportPaths,
  generateExtentReport,
  getExtentFormatter
};
