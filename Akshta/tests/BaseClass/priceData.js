const path = require('path');
const XLSX = require('xlsx');

const testDataFile = path.join(
  __dirname,
  '..',
  'TestData',
  'XLS',
  'amazon-price.xls'
);

function parseValue(value) {
  if (typeof value === 'number' || typeof value === 'boolean') {
    return value;
  }

  const text = String(value).trim();
  if (/^-?\d+(?:\.\d+)?$/.test(text)) {
    return Number(text);
  }
  return text;
}

function loadPriceData() {
  const workbook = XLSX.readFile(testDataFile);
  const sheet = workbook.Sheets[workbook.SheetNames[0]];
  const rows = XLSX.utils.sheet_to_json(sheet, { defval: '' });
  const data = {};

  for (const row of rows) {
    const key = String(row.key || '').trim();
    if (!key) {
      throw new Error(`Invalid price data row: ${JSON.stringify(row)}`);
    }
    data[key] = parseValue(row.value);
  }

  return data;
}

module.exports = loadPriceData();
