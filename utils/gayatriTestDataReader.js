const { readExcelData, readJsonData } = require('./dataReader');

function normalizeSheetNames(sheetNames) {
  if (!sheetNames) return [undefined];
  if (Array.isArray(sheetNames)) return sheetNames;
  return String(sheetNames)
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
}

/**
 * Reads rows from one or more Excel worksheets as key-value objects using row 1 headers.
 */
async function readRowsFromExcelSheet(filePath = 'data/amazon_test_data.xlsx', sheetNames) {
  const sheets = normalizeSheetNames(sheetNames);
  const allRows = [];
  for (const sheet of sheets) {
    const rows = readExcelData(filePath, sheet);
    allRows.push(...rows);
  }
  return allRows;
}

/**
 * Reads valid delivery pincode rows from an external Excel (.xlsx) file.
 */
async function readPincodesFromExcel(filePath = 'data/amazon_test_data.xlsx', sheetNames) {
  const rows = await readRowsFromExcelSheet(filePath, sheetNames);
  const records = [];
  for (const row of rows) {
    const pincode = String(row.pincode ?? row.Pincode ?? '').trim();
    if (!pincode) continue;
    const city = String(row.city ?? row.City ?? '').trim();
    records.push({ pincode, city, source: 'excel' });
  }
  if (records.length === 0) {
    throw new Error(`No pincode rows found in Excel file: ${filePath}`);
  }
  return records;
}

/**
 * Reads test data (including validPincodes and scenario2..scenario5 sections) from JSON.
 */
function readDataFromJson(filePath = 'data/amazon_test_data.json') {
  const parsed = readJsonData(filePath);
  return {
    ...parsed,
    validPincodes: Array.isArray(parsed.validPincodes)
      ? parsed.validPincodes.map((item) => ({
          pincode: String(item.pincode).trim(),
          city: String(item.city || '').trim(),
          source: 'json',
        }))
      : [],
  };
}

module.exports = {
  readPincodesFromExcel,
  readRowsFromExcelSheet,
  readDataFromJson,
};
