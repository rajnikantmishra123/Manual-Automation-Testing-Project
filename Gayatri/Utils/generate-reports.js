const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const PROJECT_ROOT = path.resolve(__dirname, '..');
const REPORTS_DIR = path.join(PROJECT_ROOT, 'reports');
const SCREENSHOTS_DIR = path.join(REPORTS_DIR, 'screenshots');
const VIDEOS_DIR = path.join(REPORTS_DIR, 'videos');
const DEFAULT_JSON_REPORT = path.join(REPORTS_DIR, 'cucumber-report.json');
const CUSTOM_REPORT_PATH = path.join(REPORTS_DIR, 'custom-report.html');
const FAILED_REPORT_PATH = path.join(REPORTS_DIR, 'failed-testcases-report.html');

const TEST_CASE_CATEGORIES = [
  'TC01 [Functional]',
  'TC02 [Dynamic]',
  'TC03 [Static]',
  'TC04 [Data-Driven]',
  'TC05 [Negative]'
];

const SCENARIO_FOLDER_BY_TAG = {
  '@Scenario1': 'Scenario_1_ProductDetails',
  '@Scenario2': 'Scenario_2_MyProfile',
  '@Scenario3': 'Scenario_3_TodaysDeals',
  '@Scenario4': 'Scenario_4_GiftCards',
  '@Scenario5': 'Scenario_5_CustomerService'
};

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatDurationMs(ns) {
  const ms = Math.round((Number(ns) || 0) / 1e6);
  if (ms < 1000) return `${ms}ms`;
  const secs = (ms / 1000).toFixed(2);
  if (Number(secs) < 60) return `${secs}s`;
  const mins = Math.floor(Number(secs) / 60);
  const rem = (Number(secs) - mins * 60).toFixed(1);
  return `${mins}m ${rem}s`;
}

function getImageEmbeddings(step) {
  return (step.embeddings || [])
    .filter((emb) => String(emb.mime_type || '').startsWith('image/') && emb.data)
    .map((emb) => `data:${emb.mime_type};base64,${emb.data}`);
}

function resolveScenarioFolderFromTags(tags = [], fallbackName = '') {
  for (const tag of tags) {
    if (SCENARIO_FOLDER_BY_TAG[tag]) return SCENARIO_FOLDER_BY_TAG[tag];
  }
  return String(fallbackName || '')
    .replace(/[^a-z0-9_-]+/gi, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 80);
}

function findChromeDiskScreenshot(scenarioFolder, tcIndex) {
  if (!scenarioFolder) return null;
  const folderPath = path.join(SCREENSHOTS_DIR, scenarioFolder);
  if (!fs.existsSync(folderPath)) return null;
  const tcNum = tcIndex + 1;
  for (const candidate of [
    `${tcNum}_TC0${tcNum}_chrome.png`,
    `${tcNum}_TC0${tcNum}_chrome_FAILED.png`
  ]) {
    if (fs.existsSync(path.join(folderPath, candidate))) {
      return `screenshots/${scenarioFolder}/${candidate}`;
    }
  }
  return null;
}

function findChromeDiskVideos(scenarioFolder) {
  if (!scenarioFolder) return [];
  const folderPath = path.join(VIDEOS_DIR, scenarioFolder);
  if (!fs.existsSync(folderPath)) return [];
  return fs
    .readdirSync(folderPath)
    .filter((name) => name.toLowerCase().endsWith('.webm'))
    .sort()
    .map((name) => ({
      name,
      relPath: `videos/${scenarioFolder}/${name}`
    }));
}

function buildTestCaseSummary(label, steps, tcIdx, scenarioFolder, allowChromeDiskAssets) {
  const statuses = steps.map((s) => s.result?.status || 'unknown');
  let status = 'passed';
  if (statuses.includes('failed')) {
    status = 'failed';
  } else if (statuses.some((s) => s === 'skipped' || s === 'pending' || s === 'undefined')) {
    status = 'skipped';
  }

  const durationNs = steps.reduce((sum, s) => sum + (Number(s.result?.duration) || 0), 0);
  const failedStep = steps.find((s) => s.result?.status === 'failed') || null;
  let screenshots = steps.flatMap(getImageEmbeddings);
  if (screenshots.length === 0 && allowChromeDiskAssets) {
    const diskShot = findChromeDiskScreenshot(scenarioFolder, tcIdx);
    if (diskShot) screenshots = [diskShot];
  }
  const outcomeStep =
    [...steps].reverse().find((s) => /^(then|but)$/i.test(String(s.keyword || '').trim())) ||
    steps[steps.length - 1];

  return {
    label,
    title: outcomeStep
      ? `${String(outcomeStep.keyword || '').trim()} ${outcomeStep.name || ''}`.trim()
      : label,
    status,
    durationNs,
    steps,
    failedStep,
    screenshots
  };
}

function groupStepsIntoTestCases(visibleSteps, scenarioFolder, allowChromeDiskAssets) {
  const testCases = [];
  let buffer = [];
  let tcIdx = 0;

  for (const step of visibleSteps) {
    const keyword = String(step.keyword || '').trim().toLowerCase();
    const isBackgroundStep =
      keyword === 'given' && /logged in on amazon/i.test(String(step.name || ''));
    if (isBackgroundStep && buffer.length === 0 && testCases.length === 0) {
      continue;
    }

    buffer.push(step);
    if (keyword === 'then' || keyword === 'but') {
      const label = TEST_CASE_CATEGORIES[tcIdx] || `TC0${tcIdx + 1}`;
      testCases.push(
        buildTestCaseSummary(label, buffer, tcIdx, scenarioFolder, allowChromeDiskAssets)
      );
      buffer = [];
      tcIdx += 1;
    }
  }

  if (buffer.length > 0) {
    const label = TEST_CASE_CATEGORIES[tcIdx] || `TC0${tcIdx + 1}`;
    testCases.push(
      buildTestCaseSummary(label, buffer, tcIdx, scenarioFolder, allowChromeDiskAssets)
    );
  }

  return testCases;
}

function parseCucumberReport(jsonPath = DEFAULT_JSON_REPORT, { browserLabel = '' } = {}) {
  if (!fs.existsSync(jsonPath)) {
    throw new Error(`Cucumber JSON report not found at: ${jsonPath}`);
  }
  const normalizedBrowser = String(browserLabel || '').trim().toLowerCase();
  const allowChromeDiskAssets = !normalizedBrowser || normalizedBrowser === 'chrome';

  const features = JSON.parse(fs.readFileSync(jsonPath, 'utf8'));
  const scenarios = [];

  for (const feature of features) {
    for (const element of feature.elements || []) {
      const visibleSteps = (element.steps || []).filter((s) => !s.hidden);
      const allSteps = element.steps || [];
      const hasFailed = allSteps.some((s) => s.result?.status === 'failed');
      const hasSkipped = visibleSteps.some((s) => s.result?.status === 'skipped');
      const status = hasFailed ? 'failed' : hasSkipped ? 'skipped' : 'passed';
      const durationNs = allSteps.reduce((sum, s) => sum + (Number(s.result?.duration) || 0), 0);
      const tags = (element.tags || []).map((t) => t.name);
      const scenarioFolder = resolveScenarioFolderFromTags(tags, element.name);
      const testCases = groupStepsIntoTestCases(
        visibleSteps,
        scenarioFolder,
        allowChromeDiskAssets
      );
      const videos = allowChromeDiskAssets ? findChromeDiskVideos(scenarioFolder) : [];

      scenarios.push({
        featureName: feature.name || 'Unnamed Feature',
        uri: feature.uri || '',
        line: element.line || feature.line || '',
        name: element.name || 'Unnamed Scenario',
        tags,
        scenarioFolder,
        status,
        durationNs,
        visibleSteps,
        testCases,
        videos,
        failedSteps: allSteps.filter((s) => s.result?.status === 'failed')
      });
    }
  }

  const allTestCases = scenarios.flatMap((s) =>
    s.testCases.map((tc) => ({ ...tc, scenarioName: s.name, featureUri: s.uri }))
  );
  const allVisibleSteps = scenarios.flatMap((s) => s.visibleSteps);

  return {
    generatedAt: new Date().toLocaleString(),
    sourcePath: path.relative(PROJECT_ROOT, jsonPath).replace(/\\/g, '/'),
    browserLabel: browserLabel ? browserLabel.toUpperCase() : 'CHROME (PRIMARY)',
    environment: {
      os: `${os.type()} ${os.release()} (${os.arch()})`,
      nodeVersion: process.version,
      framework: 'Playwright + Cucumber BDD',
      application: 'Amazon.in (Post-Login E2E)'
    },
    scenarios,
    summary: {
      totalScenarios: scenarios.length,
      passedScenarios: scenarios.filter((s) => s.status === 'passed').length,
      failedScenarios: scenarios.filter((s) => s.status !== 'passed').length,
      totalTestCases: allTestCases.length,
      passedTestCases: allTestCases.filter((tc) => tc.status === 'passed').length,
      failedTestCases: allTestCases.filter((tc) => tc.status === 'failed').length,
      skippedTestCases: allTestCases.filter((tc) => tc.status === 'skipped').length,
      totalSteps: allVisibleSteps.length,
      passedSteps: allVisibleSteps.filter((s) => s.result?.status === 'passed').length,
      failedSteps: allVisibleSteps.filter((s) => s.result?.status === 'failed').length,
      skippedSteps: allVisibleSteps.filter((s) => s.result?.status === 'skipped').length,
      totalDurationNs: scenarios.reduce((sum, s) => sum + s.durationNs, 0)
    }
  };
}

function renderDonutSvg(title, passed, failed, skipped) {
  const total = passed + failed + skipped;
  const r = 36;
  const c = 2 * Math.PI * r;
  const pct = total > 0 ? Math.round((passed / total) * 100) : 0;

  let segments = '';
  if (total === 0) {
    segments = `<circle cx="48" cy="48" r="${r}" fill="none" stroke="#e5e7eb" stroke-width="10" />`;
  } else {
    const passLen = (passed / total) * c;
    const failLen = (failed / total) * c;
    const skipLen = (skipped / total) * c;
    let offset = 0;

    if (passLen > 0) {
      segments += `<circle cx="48" cy="48" r="${r}" fill="none" stroke="#16a34a" stroke-width="10" stroke-dasharray="${passLen.toFixed(2)} ${c.toFixed(2)}" stroke-dashoffset="-${offset.toFixed(2)}" transform="rotate(-90 48 48)" />`;
      offset += passLen;
    }
    if (failLen > 0) {
      segments += `<circle cx="48" cy="48" r="${r}" fill="none" stroke="#dc2626" stroke-width="10" stroke-dasharray="${failLen.toFixed(2)} ${c.toFixed(2)}" stroke-dashoffset="-${offset.toFixed(2)}" transform="rotate(-90 48 48)" />`;
      offset += failLen;
    }
    if (skipLen > 0) {
      segments += `<circle cx="48" cy="48" r="${r}" fill="none" stroke="#d97706" stroke-width="10" stroke-dasharray="${skipLen.toFixed(2)} ${c.toFixed(2)}" stroke-dashoffset="-${offset.toFixed(2)}" transform="rotate(-90 48 48)" />`;
    }
  }

  return `
    <div class="chart-card">
      <div class="chart-title">${escapeHtml(title)}</div>
      <div class="chart-body">
        <svg width="96" height="96" viewBox="0 0 96 96" aria-label="${escapeHtml(title)}">
          <circle cx="48" cy="48" r="${r}" fill="none" stroke="#f1f5f9" stroke-width="10" />
          ${segments}
          <text x="48" y="52" text-anchor="middle" font-size="16" font-weight="700" fill="#0f172a">${pct}%</text>
        </svg>
        <div class="chart-legend">
          <div><span class="dot pass"></span>Passed: <strong>${passed}</strong></div>
          <div><span class="dot fail"></span>Failed: <strong>${failed}</strong></div>
          <div><span class="dot skip"></span>Skipped: <strong>${skipped}</strong></div>
          <div class="legend-total">Total: <strong>${total}</strong></div>
        </div>
      </div>
    </div>`;
}

function renderBaseStyles() {
  return `
    * { box-sizing: border-box; }
    body { font-family: "Segoe UI", -apple-system, BlinkMacSystemFont, Roboto, sans-serif; margin: 0; padding: 0; background: #eef2f6; color: #1e293b; }
    .topbar { background: linear-gradient(135deg, #0f172a 0%, #1e293b 100%); color: #fff; padding: 18px 28px; border-bottom: 3px solid #ff9900; }
    .topbar-inner { max-width: 1280px; margin: 0 auto; display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 14px; }
    .topbar h1 { margin: 0; font-size: 21px; color: #ff9900; letter-spacing: 0.2px; }
    .topbar .subtitle { font-size: 12.5px; color: #cbd5e1; margin-top: 4px; }
    .pill-row { display: flex; gap: 8px; flex-wrap: wrap; align-items: center; }
    .env-pill { background: rgba(255,255,255,0.1); border: 1px solid rgba(255,255,255,0.18); color: #f8fafc; padding: 5px 11px; border-radius: 999px; font-size: 12px; font-weight: 600; }
    .container { max-width: 1280px; margin: 20px auto; padding: 0 20px 32px; }
    .charts-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: 14px; margin-bottom: 16px; }
    .chart-card { background: #fff; border-radius: 10px; padding: 16px; box-shadow: 0 1px 4px rgba(15,23,42,0.08); border: 1px solid #e2e8f0; }
    .chart-title { font-size: 13px; font-weight: 700; text-transform: uppercase; color: #475569; margin-bottom: 10px; letter-spacing: 0.4px; }
    .chart-body { display: flex; align-items: center; gap: 16px; }
    .chart-legend { font-size: 13px; line-height: 1.7; color: #334155; }
    .legend-total { border-top: 1px solid #e2e8f0; margin-top: 4px; padding-top: 3px; color: #0f172a; }
    .dot { display: inline-block; width: 9px; height: 9px; border-radius: 50%; margin-right: 7px; }
    .dot.pass { background: #16a34a; }
    .dot.fail { background: #dc2626; }
    .dot.skip { background: #d97706; }
    .cards { display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 12px; margin-bottom: 16px; }
    .card { background: #fff; border-radius: 10px; padding: 14px 16px; box-shadow: 0 1px 4px rgba(15,23,42,0.07); border-left: 4px solid #2563eb; }
    .card.pass { border-left-color: #16a34a; }
    .card.fail { border-left-color: #dc2626; }
    .card.warn { border-left-color: #d97706; }
    .card .label { font-size: 11px; text-transform: uppercase; color: #64748b; font-weight: 700; letter-spacing: 0.4px; }
    .card .value { font-size: 24px; font-weight: 700; margin-top: 4px; color: #0f172a; }
    .env-bar { background: #fff; border: 1px solid #e2e8f0; border-radius: 10px; padding: 12px 16px; margin-bottom: 16px; display: grid; grid-template-columns: repeat(auto-fit, minmax(210px, 1fr)); gap: 10px; font-size: 12.5px; }
    .env-item span { color: #64748b; font-weight: 600; display: block; font-size: 11px; text-transform: uppercase; }
    .toolbar { background: #fff; border: 1px solid #e2e8f0; border-radius: 10px; padding: 12px 16px; margin-bottom: 16px; display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 10px; }
    .filter-group { display: flex; gap: 8px; flex-wrap: wrap; }
    .btn { border: 1px solid #cbd5e1; background: #f8fafc; color: #334155; padding: 6px 13px; border-radius: 7px; font-size: 12.5px; font-weight: 600; cursor: pointer; }
    .btn:hover { background: #e2e8f0; }
    .btn.active { background: #0f172a; color: #fff; border-color: #0f172a; }
    .search-box { padding: 7px 12px; border: 1px solid #cbd5e1; border-radius: 7px; font-size: 13px; min-width: 240px; }
    .section { background: #fff; border-radius: 10px; padding: 18px 20px; margin-bottom: 16px; box-shadow: 0 1px 4px rgba(15,23,42,0.07); border: 1px solid #e2e8f0; }
    .section-head { display: flex; justify-content: space-between; align-items: flex-start; gap: 12px; flex-wrap: wrap; border-bottom: 1px solid #e2e8f0; padding-bottom: 10px; margin-bottom: 12px; }
    .section-title { font-size: 16.5px; font-weight: 700; margin: 0; color: #0f172a; }
    .sub { font-size: 12px; color: #64748b; margin-top: 4px; }
    .tag { display: inline-block; background: #eff6ff; color: #1d4ed8; border: 1px solid #bfdbfe; padding: 2px 8px; border-radius: 999px; font-size: 11px; font-weight: 600; margin-right: 4px; }
    .badge { display: inline-block; padding: 3px 10px; border-radius: 999px; font-size: 11.5px; font-weight: 700; text-transform: uppercase; }
    .badge.passed { background: #dcfce7; color: #166534; }
    .badge.failed { background: #fee2e2; color: #991b1b; }
    .badge.skipped { background: #fef3c7; color: #92400e; }
    table { width: 100%; border-collapse: collapse; margin-top: 8px; font-size: 13px; }
    th, td { text-align: left; padding: 9px 10px; border-bottom: 1px solid #e2e8f0; vertical-align: middle; }
    th { background: #f8fafc; font-weight: 700; color: #334155; font-size: 12px; text-transform: uppercase; }
    .thumb { width: 110px; height: 64px; object-fit: cover; border-radius: 6px; border: 1px solid #cbd5e1; cursor: zoom-in; transition: transform 0.15s ease; }
    .thumb:hover { transform: scale(1.04); border-color: #2563eb; }
    .err-box { background: #fef2f2; border: 1px solid #fecaca; color: #991b1b; padding: 10px 12px; border-radius: 6px; font-family: Consolas, monospace; font-size: 12px; white-space: pre-wrap; margin-top: 8px; }
    details { margin-top: 10px; }
    summary { cursor: pointer; font-weight: 600; font-size: 13px; color: #2563eb; user-select: none; }
    .shot { max-width: 100%; max-height: 360px; border: 1px solid #cbd5e1; border-radius: 6px; margin-top: 8px; cursor: zoom-in; }
    .video-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(300px, 1fr)); gap: 12px; margin-top: 10px; }
    .video-card { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 10px; }
    .video-card video { width: 100%; border-radius: 6px; max-height: 220px; background: #000; }
    .video-name { font-size: 12px; font-weight: 600; color: #334155; margin-bottom: 6px; }
    .empty-pass { background: #ecfdf5; border: 1px solid #a7f3d0; color: #065f46; padding: 24px; border-radius: 10px; text-align: center; font-size: 16px; font-weight: 600; margin-bottom: 16px; }
    .lightbox { display: none; position: fixed; inset: 0; background: rgba(15,23,42,0.88); z-index: 9999; align-items: center; justify-content: center; padding: 24px; }
    .lightbox.open { display: flex; }
    .lightbox img { max-width: 95vw; max-height: 92vh; border-radius: 8px; box-shadow: 0 20px 50px rgba(0,0,0,0.5); }
    .lightbox-close { position: fixed; top: 16px; right: 24px; color: #fff; font-size: 28px; font-weight: 700; cursor: pointer; }
  `;
}

function renderInteractiveScript() {
  return `
  <div id="lightbox" class="lightbox" onclick="closeLightbox()">
    <span class="lightbox-close">&times;</span>
    <img id="lightbox-img" src="" alt="Screenshot Preview" />
  </div>
  <script>
    function openLightbox(src) {
      var lb = document.getElementById('lightbox');
      var img = document.getElementById('lightbox-img');
      if (lb && img) { img.src = src; lb.classList.add('open'); }
    }
    function closeLightbox() {
      var lb = document.getElementById('lightbox');
      if (lb) lb.classList.remove('open');
    }
    function filterSections(status, btn) {
      document.querySelectorAll('.filter-group .btn').forEach(function (b) { b.classList.remove('active'); });
      if (btn) btn.classList.add('active');
      var query = (document.getElementById('searchInput')?.value || '').toLowerCase();
      document.querySelectorAll('.report-item').forEach(function (el) {
        var st = el.getAttribute('data-status') || '';
        var text = (el.innerText || '').toLowerCase();
        var statusOk = status === 'all' || st === status;
        var textOk = !query || text.indexOf(query) !== -1;
        el.style.display = statusOk && textOk ? '' : 'none';
      });
    }
    function applySearch() {
      var activeBtn = document.querySelector('.filter-group .btn.active');
      var st = activeBtn ? activeBtn.getAttribute('data-filter') : 'all';
      filterSections(st, activeBtn);
    }
    function toggleAllDetails(open) {
      document.querySelectorAll('details.step-details').forEach(function (d) { d.open = open; });
    }
  </script>`;
}

function renderScenarioCard(sc, idx, { sectionAttr = '' } = {}) {
  const tagsHtml = sc.tags.map((t) => `<span class="tag">${escapeHtml(t)}</span>`).join('');
  const tcRows = sc.testCases
    .map((tc) => {
      const shotCell =
        tc.screenshots.length > 0
          ? tc.screenshots
              .map(
                (src) =>
                  `<img class="thumb" src="${escapeHtml(src)}" alt="${escapeHtml(tc.label)}" onclick="openLightbox('${escapeHtml(src)}')" />`
              )
              .join(' ')
          : '<span style="color:#94a3b8;font-size:12px;">—</span>';

      return `
      <tr>
        <td><strong>${escapeHtml(tc.label)}</strong></td>
        <td>${escapeHtml(tc.title)}</td>
        <td><span class="badge ${escapeHtml(tc.status)}">${escapeHtml(tc.status)}</span></td>
        <td>${escapeHtml(formatDurationMs(tc.durationNs))}</td>
        <td>${shotCell}</td>
      </tr>`;
    })
    .join('');

  const stepRows = sc.visibleSteps
    .map((st) => {
      const stepStatus = st.result?.status || 'unknown';
      const errHtml = st.result?.error_message
        ? `<div class="err-box">${escapeHtml(st.result.error_message)}</div>`
        : '';
      return `
      <tr>
        <td><strong>${escapeHtml(String(st.keyword || '').trim())}</strong> ${escapeHtml(st.name || '')}${errHtml}</td>
        <td><span class="badge ${escapeHtml(stepStatus)}">${escapeHtml(stepStatus)}</span></td>
        <td>${escapeHtml(formatDurationMs(st.result?.duration))}</td>
      </tr>`;
    })
    .join('');

  const videoSection =
    sc.videos.length > 0
      ? `<details class="step-details">
          <summary>Execution Video (${sc.videos.length} Chrome recording${sc.videos.length > 1 ? 's' : ''})</summary>
          <div class="video-grid">
            ${sc.videos
              .map(
                (v) => `
              <div class="video-card">
                <div class="video-name">${escapeHtml(v.name)}</div>
                <video controls preload="metadata" src="${escapeHtml(v.relPath)}"></video>
              </div>`
              )
              .join('')}
          </div>
        </details>`
      : '';

  return `
  <div class="section report-item" data-status="${escapeHtml(sc.status)}" ${sectionAttr}>
    <div class="section-head">
      <div>
        <h2 class="section-title">${idx + 1}. ${escapeHtml(sc.name)}</h2>
        <div class="sub">${tagsHtml} ${escapeHtml(sc.uri)}:${escapeHtml(sc.line)} | Duration: ${escapeHtml(formatDurationMs(sc.durationNs))} | Test Cases: ${sc.testCases.length}</div>
      </div>
      <span class="badge ${escapeHtml(sc.status)}">${escapeHtml(sc.status)}</span>
    </div>
    <table>
      <thead>
        <tr><th>Test Case</th><th>Verification</th><th>Status</th><th>Duration</th><th>Screenshot (Chrome)</th></tr>
      </thead>
      <tbody>${tcRows}</tbody>
    </table>
    <details class="step-details">
      <summary>View all ${sc.visibleSteps.length} step execution details</summary>
      <table>
        <thead><tr><th>Step</th><th>Status</th><th>Duration</th></tr></thead>
        <tbody>${stepRows}</tbody>
      </table>
    </details>
    ${videoSection}
  </div>`;
}

function buildCustomHtml(report) {
  const { summary, scenarios, generatedAt, browserLabel, environment, sourcePath } = report;
  const passRate = summary.totalTestCases
    ? ((summary.passedTestCases / summary.totalTestCases) * 100).toFixed(1)
    : '0.0';

  const scenarioBlocks = scenarios
    .map((sc, idx) => renderScenarioCard(sc, idx))
    .join('');

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>Extended Automation Execution Report - Amazon.in</title>
  <style>${renderBaseStyles()}</style>
</head>
<body>
  <div class="topbar">
    <div class="topbar-inner">
      <div>
        <h1>Amazon.in Automation — Extended Customized Report</h1>
        <div class="subtitle">Generated: ${escapeHtml(generatedAt)} | Source: ${escapeHtml(sourcePath)}</div>
      </div>
      <div class="pill-row">
        <span class="env-pill">Browser: ${escapeHtml(browserLabel)}</span>
        <span class="env-pill">Duration: ${escapeHtml(formatDurationMs(summary.totalDurationNs))}</span>
        <span class="env-pill">Pass Rate: ${passRate}%</span>
      </div>
    </div>
  </div>

  <div class="container">
    <div class="env-bar">
      <div class="env-item"><span>Application</span>${escapeHtml(environment.application)}</div>
      <div class="env-item"><span>Framework</span>${escapeHtml(environment.framework)}</div>
      <div class="env-item"><span>Operating System</span>${escapeHtml(environment.os)}</div>
      <div class="env-item"><span>Runtime</span>Node ${escapeHtml(environment.nodeVersion)}</div>
    </div>

    <div class="charts-grid">
      ${renderDonutSvg('Scenarios', summary.passedScenarios, summary.failedScenarios, 0)}
      ${renderDonutSvg('Test Cases', summary.passedTestCases, summary.failedTestCases, summary.skippedTestCases)}
      ${renderDonutSvg('Steps', summary.passedSteps, summary.failedSteps, summary.skippedSteps)}
    </div>

    <div class="cards">
      <div class="card"><div class="label">Total Scenarios</div><div class="value">${summary.totalScenarios}</div></div>
      <div class="card pass"><div class="label">Passed Scenarios</div><div class="value">${summary.passedScenarios}</div></div>
      <div class="card fail"><div class="label">Failed Scenarios</div><div class="value">${summary.failedScenarios}</div></div>
      <div class="card"><div class="label">Total Test Cases</div><div class="value">${summary.totalTestCases}</div></div>
      <div class="card pass"><div class="label">Passed Test Cases</div><div class="value">${summary.passedTestCases}</div></div>
      <div class="card fail"><div class="label">Failed Test Cases</div><div class="value">${summary.failedTestCases}</div></div>
      <div class="card warn"><div class="label">Skipped Steps</div><div class="value">${summary.skippedSteps}</div></div>
    </div>

    <div class="toolbar">
      <div class="filter-group">
        <button class="btn active" data-filter="all" onclick="filterSections('all', this)">All (${summary.totalScenarios})</button>
        <button class="btn" data-filter="passed" onclick="filterSections('passed', this)">Passed (${summary.passedScenarios})</button>
        <button class="btn" data-filter="failed" onclick="filterSections('failed', this)">Failed (${summary.failedScenarios})</button>
      </div>
      <div class="filter-group">
        <input id="searchInput" class="search-box" type="text" placeholder="Search scenario, TC, or step..." oninput="applySearch()" />
        <button class="btn" onclick="toggleAllDetails(true)">Expand All</button>
        <button class="btn" onclick="toggleAllDetails(false)">Collapse All</button>
      </div>
    </div>

    ${scenarioBlocks}
  </div>
  ${renderInteractiveScript()}
</body>
</html>`;
}

function collectFailedItems(scenarios) {
  const failedItems = [];
  for (const sc of scenarios) {
    if (sc.status === 'passed') continue;
    for (const tc of sc.testCases) {
      if (tc.status === 'failed') {
        failedItems.push({
          scenarioName: sc.name,
          tags: sc.tags,
          location: `${sc.uri}:${tc.failedStep?.line || sc.line}`,
          testCaseLabel: tc.label,
          testCaseTitle: tc.title,
          durationNs: tc.durationNs,
          stepName: tc.failedStep
            ? `${String(tc.failedStep.keyword || '').trim()} ${tc.failedStep.name || ''}`.trim()
            : tc.title,
          errorMessage: tc.failedStep?.result?.error_message || 'Step failed without error message.',
          steps: tc.steps,
          screenshots: tc.screenshots,
          videos: sc.videos
        });
      }
    }
    if (sc.testCases.every((tc) => tc.status !== 'failed') && sc.failedSteps.length > 0) {
      for (const fsStep of sc.failedSteps) {
        failedItems.push({
          scenarioName: sc.name,
          tags: sc.tags,
          location: `${sc.uri}:${fsStep.line || sc.line}`,
          testCaseLabel: 'Hook / Setup',
          testCaseTitle: fsStep.keyword || 'Hook',
          durationNs: Number(fsStep.result?.duration) || 0,
          stepName: fsStep.name || fsStep.keyword || 'Hook failure',
          errorMessage: fsStep.result?.error_message || 'Hook failed without error message.',
          steps: [fsStep],
          screenshots: getImageEmbeddings(fsStep),
          videos: sc.videos
        });
      }
    }
  }
  return failedItems;
}

function renderFailedItemCard(item, idx, { suiteLabel = '', suiteKey = '' } = {}) {
  const tagsHtml = (item.tags || []).map((t) => `<span class="tag">${escapeHtml(t)}</span>`).join('');
  const suiteBadge = suiteLabel
    ? `<span class="tag" style="background:#fef3c7;color:#92400e;border-color:#fde68a;">${escapeHtml(suiteLabel)}</span>`
    : '';
  const traceRows = (item.steps || [])
    .map((st) => {
      const stStatus = st.result?.status || 'unknown';
      return `<tr>
        <td><strong>${escapeHtml(String(st.keyword || '').trim())}</strong> ${escapeHtml(st.name || '')}</td>
        <td><span class="badge ${escapeHtml(stStatus)}">${escapeHtml(stStatus)}</span></td>
        <td>${escapeHtml(formatDurationMs(st.result?.duration))}</td>
      </tr>`;
    })
    .join('');

  return `
    <div class="section report-item" data-status="failed" ${suiteKey ? `data-suite-group="${escapeHtml(suiteKey)}"` : ''}>
      <div class="section-head">
        <div>
          <h2 class="section-title">${idx + 1}. ${escapeHtml(item.scenarioName)} — ${escapeHtml(item.testCaseLabel)}</h2>
          <div class="sub">${suiteBadge}${tagsHtml} Location: ${escapeHtml(item.location)} | Duration: ${escapeHtml(formatDurationMs(item.durationNs))}</div>
        </div>
        <span class="badge failed">FAILED</span>
      </div>
      <div><strong>Failed Step:</strong> ${escapeHtml(item.stepName)}</div>
      <div class="err-box">${escapeHtml(item.errorMessage)}</div>
      <details class="step-details">
        <summary>Test Case Step Trace (${(item.steps || []).length} steps)</summary>
        <table>
          <thead><tr><th>Step</th><th>Status</th><th>Duration</th></tr></thead>
          <tbody>${traceRows}</tbody>
        </table>
      </details>
      ${item.screenshots
        .map(
          (src, sIdx) =>
            `<details class="step-details" open><summary>Failure Screenshot ${sIdx + 1}</summary><img class="shot" src="${escapeHtml(src)}" alt="Failure Screenshot" onclick="openLightbox('${escapeHtml(src)}')" /></details>`
        )
        .join('')}
    </div>`;
}

function buildFailedHtml(report) {
  const { summary, scenarios, generatedAt, browserLabel, environment, sourcePath } = report;
  const failedItems = collectFailedItems(scenarios);

  const passedSummaryRows = scenarios
    .map(
      (sc, idx) => `
      <tr>
        <td>${idx + 1}. ${escapeHtml(sc.name)}</td>
        <td>${sc.testCases.length} TCs</td>
        <td><span class="badge ${escapeHtml(sc.status)}">${escapeHtml(sc.status)}</span></td>
        <td>${escapeHtml(formatDurationMs(sc.durationNs))}</td>
      </tr>`
    )
    .join('');

  const failureBlocks =
    failedItems.length === 0
      ? `<div class="empty-pass">0 Failed Test Cases! All ${summary.totalScenarios} Scenario(s) and ${summary.totalTestCases} Test Case(s) Passed on ${escapeHtml(browserLabel)}.</div>
         <div class="section">
           <div class="section-head"><h2 class="section-title">Verified Passing Coverage</h2></div>
           <table>
             <thead><tr><th>Scenario</th><th>Test Cases</th><th>Status</th><th>Duration</th></tr></thead>
             <tbody>${passedSummaryRows}</tbody>
           </table>
         </div>`
      : failedItems.map((item, idx) => renderFailedItemCard(item, idx)).join('');

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>Extended Failed Test Cases Report - Amazon.in</title>
  <style>${renderBaseStyles()}</style>
</head>
<body>
  <div class="topbar">
    <div class="topbar-inner">
      <div>
        <h1>Amazon.in Automation — Extended Failed Test Cases Report</h1>
        <div class="subtitle">Generated: ${escapeHtml(generatedAt)} | Source: ${escapeHtml(sourcePath)}</div>
      </div>
      <div class="pill-row">
        <span class="env-pill">Browser: ${escapeHtml(browserLabel)}</span>
        <span class="env-pill">Failed TCs: ${failedItems.length}</span>
        <span class="env-pill">Duration: ${escapeHtml(formatDurationMs(summary.totalDurationNs))}</span>
      </div>
    </div>
  </div>

  <div class="container">
    <div class="env-bar">
      <div class="env-item"><span>Application</span>${escapeHtml(environment.application)}</div>
      <div class="env-item"><span>Framework</span>${escapeHtml(environment.framework)}</div>
      <div class="env-item"><span>Operating System</span>${escapeHtml(environment.os)}</div>
      <div class="env-item"><span>Runtime</span>Node ${escapeHtml(environment.nodeVersion)}</div>
    </div>

    <div class="charts-grid">
      ${renderDonutSvg('Failure Rate (Scenarios)', summary.passedScenarios, summary.failedScenarios, 0)}
      ${renderDonutSvg('Failure Rate (Test Cases)', summary.passedTestCases, summary.failedTestCases, summary.skippedTestCases)}
    </div>

    <div class="cards">
      <div class="card fail"><div class="label">Failed Scenarios</div><div class="value">${summary.failedScenarios}</div></div>
      <div class="card fail"><div class="label">Failed Test Cases</div><div class="value">${summary.failedTestCases}</div></div>
      <div class="card fail"><div class="label">Failed Steps</div><div class="value">${summary.failedSteps}</div></div>
      <div class="card warn"><div class="label">Skipped Steps</div><div class="value">${summary.skippedSteps}</div></div>
    </div>

    ${
      failedItems.length > 0
        ? `<div class="toolbar">
            <div class="filter-group"><strong>Failed Cases (${failedItems.length})</strong></div>
            <div class="filter-group">
              <input id="searchInput" class="search-box" type="text" placeholder="Search failed scenario or error..." oninput="applySearch()" />
              <button class="btn" onclick="toggleAllDetails(true)">Expand All</button>
              <button class="btn" onclick="toggleAllDetails(false)">Collapse All</button>
            </div>
          </div>`
        : ''
    }

    ${failureBlocks}
  </div>
  ${renderInteractiveScript()}
</body>
</html>`;
}

function computeUniqueScenarioTotals(entries) {
  const uniqueMap = new Map();
  // Prefer the full suite first so Scenario 1..5 step counts/durations come from the full 5-scenario run,
  // then merge status from browser-specific runs without double-counting Scenario 1.
  for (const e of entries) {
    for (const sc of e.report.scenarios) {
      const key = sc.scenarioFolder || sc.name;
      if (!uniqueMap.has(key)) {
        uniqueMap.set(key, {
          status: sc.status,
          durationNs: sc.durationNs,
          testCases: sc.testCases.map((tc) => ({ status: tc.status })),
          steps: sc.visibleSteps.map((st) => ({ status: st.result?.status || 'unknown' }))
        });
      } else if (sc.status !== 'passed') {
        const existing = uniqueMap.get(key);
        if (existing.status === 'passed') existing.status = sc.status;
      }
    }
  }

  const uniqueScenarios = Array.from(uniqueMap.values());
  const allTcs = uniqueScenarios.flatMap((s) => s.testCases);
  const allSteps = uniqueScenarios.flatMap((s) => s.steps);

  return {
    scenarios: uniqueScenarios.length,
    passedScenarios: uniqueScenarios.filter((s) => s.status === 'passed').length,
    failedScenarios: uniqueScenarios.filter((s) => s.status !== 'passed').length,
    tcs: allTcs.length,
    passedTcs: allTcs.filter((tc) => tc.status === 'passed').length,
    failedTcs: allTcs.filter((tc) => tc.status === 'failed').length,
    skippedTcs: allTcs.filter((tc) => tc.status === 'skipped').length,
    steps: allSteps.length,
    passedSteps: allSteps.filter((st) => st.status === 'passed').length,
    failedSteps: allSteps.filter((st) => st.status === 'failed').length,
    skippedSteps: allSteps.filter((st) => st.status === 'skipped').length,
    durationNs: uniqueScenarios.reduce((sum, s) => sum + s.durationNs, 0)
  };
}

function buildUnifiedAllHtml(entries) {
  const generatedAt = new Date().toLocaleString();
  const totals = computeUniqueScenarioTotals(entries);
  const totalRunDurationNs = entries.reduce((sum, e) => sum + e.report.summary.totalDurationNs, 0);
  const overallRate = totals.tcs ? ((totals.passedTcs / totals.tcs) * 100).toFixed(1) : '0.0';
  const env = entries[0]?.report.environment || {
    os: `${os.type()} ${os.release()} (${os.arch()})`,
    nodeVersion: process.version,
    framework: 'Playwright + Cucumber BDD',
    application: 'Amazon.in (Post-Login E2E)'
  };

  const overviewRows = entries
    .map((e) => {
      const s = e.report.summary;
      const rate = s.totalTestCases ? ((s.passedTestCases / s.totalTestCases) * 100).toFixed(1) : '0.0';
      const suiteStatus = s.failedScenarios > 0 ? 'failed' : 'passed';
      return `
      <tr>
        <td><strong>${escapeHtml(e.label)}</strong></td>
        <td><span class="badge ${suiteStatus}">${suiteStatus}</span></td>
        <td>${s.passedScenarios}/${s.totalScenarios}</td>
        <td>${s.passedTestCases}/${s.totalTestCases}</td>
        <td>${s.passedSteps}/${s.totalSteps}</td>
        <td>${rate}%</td>
        <td>${escapeHtml(formatDurationMs(s.totalDurationNs))}</td>
      </tr>`;
    })
    .join('');

  const tabButtons = entries
    .map(
      (e) =>
        `<button class="btn" data-suite="${escapeHtml(e.key)}" onclick="filterSuite('${escapeHtml(e.key)}', this)">${escapeHtml(e.label)} (${e.report.summary.totalScenarios})</button>`
    )
    .join('');

  const suiteBlocks = entries
    .map((e) => {
      const cards = e.report.scenarios
        .map((sc, idx) =>
          renderScenarioCard(sc, idx, { sectionAttr: `data-suite="${escapeHtml(e.key)}"` })
        )
        .join('');
      return `
      <div class="suite-group" data-suite-group="${escapeHtml(e.key)}">
        <div class="section" style="background:#0f172a;color:#fff;border-color:#0f172a;">
          <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;">
            <div>
              <strong style="font-size:16px;color:#ff9900;">${escapeHtml(e.label)}</strong>
              <div style="font-size:12px;color:#cbd5e1;">Source: ${escapeHtml(e.report.sourcePath)} | Updated: ${escapeHtml(e.updatedAt)} | Duration: ${escapeHtml(formatDurationMs(e.report.summary.totalDurationNs))}</div>
            </div>
            <span class="badge ${e.report.summary.failedScenarios > 0 ? 'failed' : 'passed'}">${e.report.summary.passedTestCases}/${e.report.summary.totalTestCases} TCs Passed</span>
          </div>
        </div>
        ${cards}
      </div>`;
    })
    .join('');

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>All-in-One Consolidated Automation Report - Amazon.in</title>
  <style>${renderBaseStyles()}</style>
</head>
<body>
  <div class="topbar">
    <div class="topbar-inner">
      <div>
        <h1>Amazon.in Automation — All Reports Combined (One Page)</h1>
        <div class="subtitle">Generated: ${escapeHtml(generatedAt)} | Suites Included: ${entries.length}</div>
      </div>
      <div class="pill-row">
        <span class="env-pill">Scenarios: ${totals.scenarios} (${totals.tcs} TCs)</span>
        <span class="env-pill">Combined Duration: ${escapeHtml(formatDurationMs(totalRunDurationNs))}</span>
        <span class="env-pill">Overall Pass Rate: ${overallRate}%</span>
      </div>
    </div>
  </div>

  <div class="container">
    <div class="env-bar">
      <div class="env-item"><span>Application</span>${escapeHtml(env.application)}</div>
      <div class="env-item"><span>Framework</span>${escapeHtml(env.framework)}</div>
      <div class="env-item"><span>Operating System</span>${escapeHtml(env.os)}</div>
      <div class="env-item"><span>Runtime</span>Node ${escapeHtml(env.nodeVersion)}</div>
    </div>

    <div class="charts-grid">
      ${renderDonutSvg('All Scenarios', totals.passedScenarios, totals.failedScenarios, 0)}
      ${renderDonutSvg('All Test Cases', totals.passedTcs, totals.failedTcs, totals.skippedTcs)}
      ${renderDonutSvg('All Steps', totals.passedSteps, totals.failedSteps, totals.skippedSteps)}
    </div>

    <div class="section">
      <div class="section-head"><h2 class="section-title">Execution Summary (All Suites & Browsers)</h2></div>
      <table>
        <thead>
          <tr><th>Suite / Browser</th><th>Status</th><th>Scenarios</th><th>Test Cases</th><th>Steps</th><th>Pass Rate</th><th>Duration</th></tr>
        </thead>
        <tbody>${overviewRows}</tbody>
      </table>
    </div>

    <div class="toolbar">
      <div class="filter-group suite-tabs">
        <button class="btn active" data-suite="all" onclick="filterSuite('all', this)">All Reports (${totals.scenarios})</button>
        ${tabButtons}
      </div>
      <div class="filter-group">
        <button class="btn active" data-filter="all" onclick="filterSections('all', this)">All Status</button>
        <button class="btn" data-filter="passed" onclick="filterSections('passed', this)">Passed</button>
        <button class="btn" data-filter="failed" onclick="filterSections('failed', this)">Failed</button>
        <input id="searchInput" class="search-box" type="text" placeholder="Search scenario, TC, or step..." oninput="applySearch()" />
        <button class="btn" onclick="toggleAllDetails(true)">Expand All</button>
        <button class="btn" onclick="toggleAllDetails(false)">Collapse All</button>
      </div>
    </div>

    ${suiteBlocks}
  </div>
  ${renderInteractiveScript()}
  <script>
    function filterSuite(suiteKey, btn) {
      document.querySelectorAll('.suite-tabs .btn').forEach(function (b) { b.classList.remove('active'); });
      if (btn) btn.classList.add('active');
      document.querySelectorAll('.suite-group').forEach(function (grp) {
        var key = grp.getAttribute('data-suite-group');
        grp.style.display = (suiteKey === 'all' || key === suiteKey) ? '' : 'none';
      });
    }
  </script>
</body>
</html>`;
}

function buildUnifiedFailedHtml(entries) {
  const generatedAt = new Date().toLocaleString();
  const totals = computeUniqueScenarioTotals(entries);
  const totalRunDurationNs = entries.reduce((sum, e) => sum + e.report.summary.totalDurationNs, 0);
  const env = entries[0]?.report.environment || {
    os: `${os.type()} ${os.release()} (${os.arch()})`,
    nodeVersion: process.version,
    framework: 'Playwright + Cucumber BDD',
    application: 'Amazon.in (Post-Login E2E)'
  };

  const allFailures = [];
  for (const e of entries) {
    for (const item of collectFailedItems(e.report.scenarios)) {
      allFailures.push({ ...item, suiteKey: e.key, suiteLabel: e.label });
    }
  }

  const coverageRows = entries
    .map((e) => {
      const s = e.report.summary;
      const st = s.failedScenarios > 0 ? 'failed' : 'passed';
      return `
      <tr>
        <td><strong>${escapeHtml(e.label)}</strong></td>
        <td><span class="badge ${st}">${st}</span></td>
        <td>${s.passedScenarios}/${s.totalScenarios}</td>
        <td>${s.passedTestCases}/${s.totalTestCases}</td>
        <td>${s.failedTestCases}</td>
        <td>${s.skippedSteps}</td>
        <td>${escapeHtml(formatDurationMs(s.totalDurationNs))}</td>
      </tr>`;
    })
    .join('');

  const tabButtons = entries
    .map((e) => {
      const count = allFailures.filter((f) => f.suiteKey === e.key).length;
      return `<button class="btn" data-suite="${escapeHtml(e.key)}" onclick="filterSuite('${escapeHtml(e.key)}', this)">${escapeHtml(e.label)} (${count})</button>`;
    })
    .join('');

  const failureBlocks =
    allFailures.length === 0
      ? `<div class="empty-pass">0 Failed Test Cases across all ${entries.length} suites (${totals.scenarios} Scenarios, ${totals.tcs} Test Cases Passed)!</div>`
      : allFailures
          .map((item, idx) =>
            renderFailedItemCard(item, idx, { suiteLabel: item.suiteLabel, suiteKey: item.suiteKey })
          )
          .join('');

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>All-in-One Failed Test Cases Report - Amazon.in</title>
  <style>${renderBaseStyles()}</style>
</head>
<body>
  <div class="topbar">
    <div class="topbar-inner">
      <div>
        <h1>Amazon.in Automation — All Failed Test Cases Report (One Page)</h1>
        <div class="subtitle">Generated: ${escapeHtml(generatedAt)} | Suites Checked: ${entries.length}</div>
      </div>
      <div class="pill-row">
        <span class="env-pill">Scenarios: ${totals.scenarios} (${totals.tcs} TCs)</span>
        <span class="env-pill">Failed Cases: ${allFailures.length}</span>
        <span class="env-pill">Skipped Steps: ${totals.skippedSteps}</span>
        <span class="env-pill">Combined Duration: ${escapeHtml(formatDurationMs(totalRunDurationNs))}</span>
      </div>
    </div>
  </div>

  <div class="container">
    <div class="env-bar">
      <div class="env-item"><span>Application</span>${escapeHtml(env.application)}</div>
      <div class="env-item"><span>Framework</span>${escapeHtml(env.framework)}</div>
      <div class="env-item"><span>Operating System</span>${escapeHtml(env.os)}</div>
      <div class="env-item"><span>Runtime</span>Node ${escapeHtml(env.nodeVersion)}</div>
    </div>

    <div class="charts-grid">
      ${renderDonutSvg('Failure Rate (Scenarios)', totals.passedScenarios, totals.failedScenarios, 0)}
      ${renderDonutSvg('Failure Rate (Test Cases)', totals.passedTcs, totals.failedTcs, totals.skippedTcs)}
    </div>

    <div class="cards">
      <div class="card fail"><div class="label">Failed Scenarios</div><div class="value">${totals.failedScenarios}</div></div>
      <div class="card fail"><div class="label">Failed Test Cases</div><div class="value">${totals.failedTcs}</div></div>
      <div class="card fail"><div class="label">Failed Steps</div><div class="value">${totals.failedSteps}</div></div>
      <div class="card warn"><div class="label">Skipped Steps</div><div class="value">${totals.skippedSteps}</div></div>
    </div>

    <div class="section">
      <div class="section-head"><h2 class="section-title">Failure Summary Across Suites & Browsers</h2></div>
      <table>
        <thead>
          <tr><th>Suite / Browser</th><th>Status</th><th>Scenarios</th><th>Test Cases</th><th>Failed TCs</th><th>Skipped Steps</th><th>Duration</th></tr>
        </thead>
        <tbody>${coverageRows}</tbody>
      </table>
    </div>

    ${
      allFailures.length > 0
        ? `<div class="toolbar">
            <div class="filter-group suite-tabs">
              <button class="btn active" data-suite="all" onclick="filterSuite('all', this)">All Failed (${allFailures.length})</button>
              ${tabButtons}
            </div>
            <div class="filter-group">
              <input id="searchInput" class="search-box" type="text" placeholder="Search failed scenario or error..." oninput="applySearch()" />
              <button class="btn" onclick="toggleAllDetails(true)">Expand All</button>
              <button class="btn" onclick="toggleAllDetails(false)">Collapse All</button>
            </div>
          </div>`
        : ''
    }

    ${failureBlocks}
  </div>
  ${renderInteractiveScript()}
  <script>
    function filterSuite(suiteKey, btn) {
      document.querySelectorAll('.suite-tabs .btn').forEach(function (b) { b.classList.remove('active'); });
      if (btn) btn.classList.add('active');
      document.querySelectorAll('.report-item').forEach(function (el) {
        var key = el.getAttribute('data-suite-group');
        el.style.display = (suiteKey === 'all' || key === suiteKey) ? '' : 'none';
      });
    }
  </script>
</body>
</html>`;
}

function generateAllInOneReport() {
  const candidates = [
    { key: 'full', label: 'Full Suite (All 5 Scenarios - Chrome)', file: DEFAULT_JSON_REPORT, browserLabel: 'chrome' },
    { key: 'chrome', label: 'Chrome', file: path.join(REPORTS_DIR, 'cucumber-report-chrome.json'), browserLabel: 'chrome' },
    { key: 'edge', label: 'Edge', file: path.join(REPORTS_DIR, 'cucumber-report-edge.json'), browserLabel: 'edge' },
    { key: 'firefox', label: 'Firefox', file: path.join(REPORTS_DIR, 'cucumber-report-firefox.json'), browserLabel: 'firefox' }
  ];

  const entries = [];
  for (const item of candidates) {
    if (!fs.existsSync(item.file)) continue;
    const raw = fs.readFileSync(item.file, 'utf8').trim();
    if (!raw) continue;
    try {
      const report = parseCucumberReport(item.file, { browserLabel: item.browserLabel });
      if (report.scenarios.length === 0) continue;
      entries.push({
        key: item.key,
        label: item.label,
        updatedAt: fs.statSync(item.file).mtime.toLocaleString(),
        report
      });
    } catch {
      // Skip invalid or partial JSON files
    }
  }

  if (entries.length === 0) {
    throw new Error('No valid Cucumber JSON reports found to build all-in-one reports.');
  }

  const outCustomPath = path.join(REPORTS_DIR, 'all-custom-reports.html');
  const outFailedPath = path.join(REPORTS_DIR, 'all-failed-testcases-report.html');
  fs.mkdirSync(REPORTS_DIR, { recursive: true });
  fs.writeFileSync(outCustomPath, buildUnifiedAllHtml(entries), 'utf8');
  fs.writeFileSync(outFailedPath, buildUnifiedFailedHtml(entries), 'utf8');
  console.log(`Generated All-in-One Custom Report: ${outCustomPath}`);
  console.log(`Generated All-in-One Failed Test Cases Report: ${outFailedPath}`);
  return { outCustomPath, outFailedPath };
}

function generateReports(jsonPath = DEFAULT_JSON_REPORT, { suffix = '' } = {}) {
  const report = parseCucumberReport(jsonPath, { browserLabel: suffix });
  fs.mkdirSync(REPORTS_DIR, { recursive: true });
  const tagSuffix = suffix ? `-${suffix}` : '';
  const customOut = suffix
    ? path.join(REPORTS_DIR, `custom-report${tagSuffix}.html`)
    : CUSTOM_REPORT_PATH;
  const failedOut = suffix
    ? path.join(REPORTS_DIR, `failed-testcases-report${tagSuffix}.html`)
    : FAILED_REPORT_PATH;

  fs.writeFileSync(customOut, buildCustomHtml(report), 'utf8');
  fs.writeFileSync(failedOut, buildFailedHtml(report), 'utf8');

  console.log(`Generated Custom Report: ${customOut}`);
  console.log(`Generated Failed Test Cases Report: ${failedOut}`);
  return report.summary;
}

if (require.main === module) {
  const args = process.argv.slice(2);
  if (args[0] === '--run') {
    const cucumberCli = path.join(
      PROJECT_ROOT,
      'node_modules',
      '@cucumber',
      'cucumber',
      'bin',
      'cucumber.js'
    );
    const result = spawnSync(process.execPath, [cucumberCli, ...args.slice(1)], {
      cwd: PROJECT_ROOT,
      stdio: 'inherit'
    });
    if (fs.existsSync(DEFAULT_JSON_REPORT)) {
      generateReports(DEFAULT_JSON_REPORT);
      generateAllInOneReport();
    }
    process.exit(result.status ?? 1);
  } else if (args[0] === '--all') {
    if (fs.existsSync(DEFAULT_JSON_REPORT)) {
      generateReports(DEFAULT_JSON_REPORT);
    }
    for (const browser of ['chrome', 'edge', 'firefox', 'webkit']) {
      const jsonFile = path.join(REPORTS_DIR, `cucumber-report-${browser}.json`);
      if (fs.existsSync(jsonFile)) {
        generateReports(jsonFile, { suffix: browser });
      }
    }
    generateAllInOneReport();
  } else {
    generateReports(args[0] || DEFAULT_JSON_REPORT);
  }
}

module.exports = { generateReports, generateAllInOneReport, parseCucumberReport };
