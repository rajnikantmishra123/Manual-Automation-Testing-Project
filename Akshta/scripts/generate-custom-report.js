const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const reportDir = path.join(root, 'reports');
const outputDir = path.join(reportDir, 'custom');
const inputArg = process.argv[2];

function latestJson() {
  if (inputArg) return path.resolve(process.cwd(), inputArg);
  const candidates = [];
  for (const dir of [path.join(reportDir, 'cucumber-report'), reportDir]) {
    if (!fs.existsSync(dir)) continue;
    for (const name of fs.readdirSync(dir)) {
      if (!name.endsWith('.json') || name === 'cucumber_report.json') continue;
      const file = path.join(dir, name);
      const stat = fs.statSync(file);
      if (stat.size) candidates.push({ file, time: stat.mtimeMs });
    }
  }
  candidates.sort((a, b) => b.time - a.time);
  return candidates[0]?.file;
}

function escapeHtml(value = '') {
  return String(value).replace(/[&<>"']/g, (char) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[char]));
}

function seconds(nanoseconds = 0) {
  const value = Math.max(0, Number(nanoseconds) || 0) / 1e9;
  if (value < 60) return `${value.toFixed(2)}s`;
  const minutes = Math.floor(value / 60);
  return `${minutes}m ${(value % 60).toFixed(1)}s`;
}

function statusOf(scenario) {
  const statuses = (scenario.steps || []).filter((step) => step.name).map((step) => step.result?.status).filter(Boolean);
  if (statuses.includes('failed')) return 'FAILED';
  if (statuses.includes('ambiguous') || statuses.includes('undefined')) return 'FAILED';
  if (statuses.length && statuses.every((status) => status === 'skipped' || status === 'pending')) return 'SKIPPED';
  return 'PASSED';
}

function buildData(features) {
  const scenarios = [];
  for (const feature of features || []) {
    for (const scenario of feature.elements || []) {
      if (scenario.type && scenario.type !== 'scenario' && scenario.type !== 'scenario_outline') continue;
      const steps = (scenario.steps || []).filter((step) => step.name);
      scenarios.push({
        feature: feature.name || path.basename(feature.uri || 'Feature'),
        name: scenario.name || 'Unnamed scenario',
        tags: (scenario.tags || []).map((tag) => tag.name).join(', '),
        status: statusOf(scenario),
        steps: steps.map((step) => ({
          name: step.name,
          status: String(step.result?.status || 'unknown').toUpperCase(),
          duration: seconds(step.result?.duration),
          error: step.result?.error_message || '',
        })),
        duration: seconds(steps.reduce((sum, step) => sum + (Number(step.result?.duration) || 0), 0)),
      });
    }
  }
  return scenarios;
}

function page(title, subtitle, body) {
  const generated = new Date().toLocaleString();
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escapeHtml(title)}</title>
<style>
:root{font-family:Arial,Helvetica,sans-serif;color:#253244;background:#f3f5f9}*{box-sizing:border-box}body{margin:0;padding:28px 22px 56px}.wrap{max-width:1240px;margin:auto}.hero{background:#111922;color:#fff;border-radius:12px;padding:24px;display:flex;justify-content:space-between;align-items:center;gap:16px}.hero h1{font-size:23px;margin:0 0 7px;color:#ff9900}.meta{color:#d2d8df;font-size:13px}.cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(155px,1fr));gap:13px;margin:20px 0}.card,.scenario,.empty{background:#fff;border-radius:12px;box-shadow:0 2px 8px #13223812}.card{padding:17px;border-left:4px solid #326ee8}.card.green{border-color:#20a35a}.card.red{border-color:#d83232}.card.amber{border-color:#d98113}.label{font-size:11px;color:#606b78;text-transform:uppercase}.value{font-size:26px;font-weight:700;margin-top:8px}.scenario{padding:19px;margin:14px 0}.scenario-head{display:flex;justify-content:space-between;align-items:flex-start;gap:12px;border-bottom:1px solid #e1e5eb;padding-bottom:13px;margin-bottom:12px}.scenario h2{font-size:16px;margin:0 0 7px}.sub{font-size:12px;color:#667282}.badge{font-size:11px;font-weight:bold;border-radius:20px;padding:5px 10px;white-space:nowrap}.PASSED{background:#dcf8e8;color:#17683b}.FAILED{background:#ffe2e2;color:#a52020}.SKIPPED{background:#fff0d8;color:#8a5600}table{width:100%;border-collapse:collapse;font-size:13px}th,td{text-align:left;padding:10px;border-bottom:1px solid #e5e8ed;vertical-align:top}th{background:#f8f9fb;color:#4b5665}td:nth-child(2){width:100px}td:last-child{width:80px;white-space:nowrap}.error{color:#9f2525;white-space:pre-wrap;font-size:12px;margin-top:5px}.empty{padding:26px;text-align:center;color:#17683b;background:#ecfff5;border:1px solid #b6ebce}@media(max-width:650px){body{padding:14px 10px}.hero{align-items:flex-start;flex-direction:column}table{font-size:12px}th,td{padding:8px}}
</style></head><body><main class="wrap"><header class="hero"><div><h1>${escapeHtml(title)}</h1><div class="meta">Generated: ${escapeHtml(generated)} | ${escapeHtml(subtitle)}</div></div><div class="meta">${escapeHtml(subtitle)}</div></header>${body}</main></body></html>`;
}

function cards(items) {
  return `<section class="cards">${items.map(([label, value, color]) => `<div class="card ${color}"><div class="label">${escapeHtml(label)}</div><div class="value">${value}</div></div>`).join('')}</section>`;
}

function scenarioCard(scenario, index) {
  const rows = scenario.steps.map((step) => `<tr><td>${escapeHtml(step.name)}${step.error ? `<div class="error">${escapeHtml(step.error)}</div>` : ''}</td><td><span class="badge ${step.status === 'PASSED' ? 'PASSED' : step.status === 'SKIPPED' || step.status === 'PENDING' ? 'SKIPPED' : 'FAILED'}">${escapeHtml(step.status)}</span></td><td>${escapeHtml(step.duration)}</td></tr>`).join('');
  return `<article class="scenario"><div class="scenario-head"><div><h2>${index + 1}. ${escapeHtml(scenario.feature)} — ${escapeHtml(scenario.name)}</h2><div class="sub">${escapeHtml(scenario.tags || 'No tags')} | Duration: ${escapeHtml(scenario.duration)} | Steps: ${scenario.steps.length}</div></div><span class="badge ${scenario.status}">${scenario.status}</span></div><table><thead><tr><th>Verification</th><th>Status</th><th>Duration</th></tr></thead><tbody>${rows || '<tr><td colspan="3">No steps recorded</td></tr>'}</tbody></table></article>`;
}

const input = latestJson();
if (!input || !fs.existsSync(input)) {
  console.error('No non-empty Cucumber JSON report found. Run the tests first, or pass a JSON path.');
  process.exit(1);
}
let features;
try { features = JSON.parse(fs.readFileSync(input, 'utf8')); }
catch (error) { console.error(`Could not parse ${input}: ${error.message}`); process.exit(1); }
const scenarios = buildData(features);
const passed = scenarios.filter((scenario) => scenario.status === 'PASSED').length;
const failed = scenarios.filter((scenario) => scenario.status === 'FAILED').length;
const skipped = scenarios.filter((scenario) => scenario.status === 'SKIPPED').length;
const allSteps = scenarios.flatMap((scenario) => scenario.steps);
const failedSteps = allSteps.filter((step) => ['FAILED', 'AMBIGUOUS', 'UNDEFINED'].includes(step.status)).length;
const skippedSteps = allSteps.filter((step) => ['SKIPPED', 'PENDING'].includes(step.status)).length;
const passRate = scenarios.length ? ((passed / scenarios.length) * 100).toFixed(1) : '0.0';
const generated = new Date().toLocaleString().replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '');
fs.mkdirSync(outputDir, { recursive: true });
const source = path.relative(root, input).split(path.sep).join('/');
const summary = cards([
  ['Total scenarios', scenarios.length, ''], ['Passed scenarios', passed, 'green'], ['Failed scenarios', failed, 'red'],
  ['Total test cases', scenarios.length, ''], ['Passed test cases', passed, 'green'], ['Failed test cases', failed, 'red'], ['Skipped steps', skippedSteps, 'amber'],
]);
const scenarioContent = scenarios.map(scenarioCard).join('');
const customBody = `${summary}<section>${scenarioContent}</section>`;
const customHtml = page('Amazon.in Automation — Customized Execution Report', `Source: ${source} | Pass rate: ${passRate}%`, customBody);
const failedScenarios = scenarios.filter((scenario) => scenario.status === 'FAILED');
const failedBody = cards([
  ['Failed scenarios', failed, 'red'], ['Failed test cases', failed, 'red'], ['Failed steps', failedSteps, 'red'], ['Skipped steps', skippedSteps, 'amber'],
]) + (failedScenarios.length ? failedScenarios.map(scenarioCard).join('') : `<div class="empty">0 failed test cases. All ${passed} scenarios and ${allSteps.filter((step) => step.status === 'PASSED').length} steps passed.</div>`);
const failedHtml = page('Amazon.in Automation — Failed Test Cases Report', `Source: ${source} | Failed test cases: ${failed}`, failedBody);
const customPath = path.join(outputDir, `custom-report-${generated}.html`);
const failedPath = path.join(outputDir, `failed-testcases-report-${generated}.html`);
fs.writeFileSync(customPath, customHtml);
fs.writeFileSync(failedPath, failedHtml);
console.log(`Customized report: ${path.relative(root, customPath)}`);
console.log(`Failed test cases report: ${path.relative(root, failedPath)}`);
