const fs = require('fs');
const path = require('path');
const XLSX = require('xlsx');

const projectRoot = path.resolve(__dirname, '..');
const featuresDir = path.join(projectRoot, 'BDD', 'features');
const testDataDir = path.join(projectRoot, 'tests', 'TestData');
const jsonDir = path.join(testDataDir, 'JSON');
const xlsDir = path.join(testDataDir, 'XLS');

fs.rmSync(jsonDir, { recursive: true, force: true });
fs.rmSync(xlsDir, { recursive: true, force: true });
fs.mkdirSync(jsonDir, { recursive: true });
fs.mkdirSync(xlsDir, { recursive: true });

function parseTableRow(line) {
  return line
    .trim()
    .replace(/^\|/, '')
    .replace(/\|$/, '')
    .split('|')
    .map((value) => value.trim());
}

function extractQuotedValues(text) {
  const values = [];
  const pattern = /"([^"]*)"/g;
  let match;
  while ((match = pattern.exec(text)) !== null) {
    values.push(match[1]);
  }
  return values;
}

function parseFeature(filePath) {
  const lines = fs
    .readFileSync(filePath, 'utf8')
    .split(/\r?\n/);
  const feature = {
    title: '',
    tags: [],
    backgroundSteps: [],
    scenarios: [],
  };
  let pendingTags = [];
  let currentScenario = null;
  let mode = 'feature';
  let exampleHeaders = [];

  for (const line of lines) {
    const trimmed = line.trim();

    if (/^@/.test(trimmed)) {
      pendingTags.push(
        ...trimmed.split(/\s+/).filter((tag) => tag.startsWith('@'))
      );
      continue;
    }

    const featureMatch = trimmed.match(/^Feature:\s*(.+)$/);
    if (featureMatch) {
      feature.title = featureMatch[1].trim();
      feature.tags = [...pendingTags];
      pendingTags = [];
      continue;
    }

    if (/^Background:\s*$/.test(trimmed)) {
      mode = 'background';
      continue;
    }

    const scenarioMatch = trimmed.match(
      /^Scenario(?: Outline)?\s*:\s*(.+)$/
    );
    if (scenarioMatch) {
      const fullName = scenarioMatch[1].trim();
      const scenarioId = fullName.split(/\s+/)[0];
      const scenarioName = fullName
        .slice(scenarioId.length)
        .trim();
      currentScenario = {
        scenarioId,
        scenarioName,
        tags: [...feature.tags, ...pendingTags],
        backgroundSteps: [...feature.backgroundSteps],
        steps: [],
        examples: [],
        inlineValues: [],
      };
      feature.scenarios.push(currentScenario);
      pendingTags = [];
      mode = 'scenario';
      exampleHeaders = [];
      continue;
    }

    if (/^Examples:\s*$/.test(trimmed)) {
      mode = 'examples';
      exampleHeaders = [];
      continue;
    }

    if (mode === 'examples' && /^\|/.test(trimmed)) {
      const cells = parseTableRow(trimmed);
      if (exampleHeaders.length === 0) {
        exampleHeaders = cells;
      } else {
        const row = {};
        exampleHeaders.forEach((header, index) => {
          row[header] = cells[index] || '';
        });
        currentScenario.examples.push(row);
      }
      continue;
    }

    const stepMatch = trimmed.match(
      /^(Given|When|Then|And|But)\s+(.+)$/
    );
    if (stepMatch) {
      const step = {
        keyword: stepMatch[1],
        text: stepMatch[2],
      };
      if (mode === 'background') {
        feature.backgroundSteps.push(step);
      } else if (mode === 'scenario' && currentScenario) {
        currentScenario.steps.push(step);
        for (const value of extractQuotedValues(step.text)) {
          currentScenario.inlineValues.push({
            step: `${step.keyword} ${step.text}`,
            value,
          });
        }
      }
    }
  }

  return feature;
}

function writeConsolidatedJson(featureFile, feature) {
  const jsonFile = path.join(
    jsonDir,
    featureFile.replace(/\.feature$/, '.json')
  );
  const jsonData = {
    featureFile,
    featureTitle: feature.title,
    featureTags: feature.tags,
    backgroundSteps: feature.backgroundSteps,
    scenarios: feature.scenarios.map((scenario) => ({
      scenarioId: scenario.scenarioId,
      scenarioName: scenario.scenarioName,
      tags: scenario.tags,
      backgroundSteps: scenario.backgroundSteps,
      steps: scenario.steps,
      testData: {
        examples: scenario.examples,
        inlineValues: scenario.inlineValues,
      },
    })),
  };

  fs.writeFileSync(jsonFile, JSON.stringify(jsonData, null, 2));
}

function createTestDataRows(scenario) {
  const testDataRows = [];

  scenario.examples.forEach((example, index) => {
    for (const [key, value] of Object.entries(example)) {
      testDataRows.push({
        scenarioId: scenario.scenarioId,
        type: 'example',
        exampleIndex: index + 1,
        key,
        value,
      });
    }
  });

  scenario.inlineValues.forEach((inline, index) => {
    testDataRows.push({
      scenarioId: scenario.scenarioId,
      type: 'inline',
      exampleIndex: index + 1,
      key: inline.step,
      value: inline.value,
    });
  });

  if (testDataRows.length === 0) {
    testDataRows.push({
      scenarioId: scenario.scenarioId,
      type: 'none',
      exampleIndex: '',
      key: '',
      value: '',
    });
  }

  return testDataRows;
}

function writeConsolidatedXls(featureFile, feature) {
  const workbook = XLSX.utils.book_new();
  const scenarioRows = feature.scenarios.map((scenario) => ({
    scenarioId: scenario.scenarioId,
    scenarioName: scenario.scenarioName,
    featureFile,
    featureTitle: feature.title,
    tags: scenario.tags.join(' '),
  }));
  const testDataRows = feature.scenarios.flatMap(
    createTestDataRows
  );

  XLSX.utils.book_append_sheet(
    workbook,
    XLSX.utils.json_to_sheet(scenarioRows),
    'Scenarios'
  );
  XLSX.utils.book_append_sheet(
    workbook,
    XLSX.utils.json_to_sheet(testDataRows),
    'TestData'
  );

  const xlsFile = path.join(
    xlsDir,
    featureFile.replace(/\.feature$/, '.xls')
  );
  XLSX.writeFile(workbook, xlsFile, { bookType: 'biff8' });
}

const featureFiles = fs
  .readdirSync(featuresDir)
  .filter((file) => file.endsWith('.feature'))
  .sort();

let scenarioCount = 0;
for (const featureFile of featureFiles) {
  const feature = parseFeature(path.join(featuresDir, featureFile));
  scenarioCount += feature.scenarios.length;
  writeConsolidatedJson(featureFile, feature);
  writeConsolidatedXls(featureFile, feature);
}

console.log(
  `Generated one JSON and one XLS file for each of ` +
    `${featureFiles.length} feature files (${scenarioCount} scenarios).`
);
