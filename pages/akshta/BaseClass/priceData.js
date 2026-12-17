const { readExcelRows } = require('../../../utils/akshtaUtils');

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

function loadPriceData(filePath) {
  const rows = readExcelRows(filePath);
  if (rows.length === 0) {
    throw new Error(`Excel file contains no price data rows: "${filePath}"`);
  }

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

module.exports = loadPriceData;
