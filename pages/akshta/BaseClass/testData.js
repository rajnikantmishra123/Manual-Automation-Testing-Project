const { readExcelRows } = require('../../../utils/akshtaUtils');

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

function loadTestData(filePath) {
  const rows = readExcelRows(filePath);
  if (rows.length === 0) {
    throw new Error(`Excel file contains no test data rows: "${filePath}"`);
  }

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

module.exports = loadTestData;
