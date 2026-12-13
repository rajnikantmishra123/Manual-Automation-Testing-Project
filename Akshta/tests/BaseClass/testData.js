const path = require('path');
const XLSX = require('xlsx');

const testDataFile = path.join(__dirname, 'testData.xls');

function parseValue(value) {
  if (typeof value === 'number' || typeof value === 'boolean') {
    return value;
  }

  const text = String(value).trim();
  if (/^-?\d+(?:\.\d+)?$/.test(text)) {
    return Number(text);
  }
  if (/^(true|false)$/i.test(text)) {
    return text.toLowerCase() === 'true';
  }
  return text;
}

function loadTestData() {
  const workbook = XLSX.readFile(testDataFile);
  const sheet = workbook.Sheets[workbook.SheetNames[0]];
  const rows = XLSX.utils.sheet_to_json(sheet, { defval: '' });
  const testData = {};

  for (const row of rows) {
    const section = String(row.section || '').trim();
    const key = String(row.key || '').trim();

    if (!section || !key) {
      throw new Error(`Invalid test data row: ${JSON.stringify(row)}`);
    }

    const value = parseValue(row.value);
    if (section === 'root') {
      testData[key] = value;
    } else {
      testData[section] = testData[section] || {};
      testData[section][key] = value;
    }
  }

  return testData;
}

module.exports = loadTestData();
