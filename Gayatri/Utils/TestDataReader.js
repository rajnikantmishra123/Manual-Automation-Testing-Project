const fs = require('node:fs');
const path = require('node:path');
const ExcelJS = require('exceljs');

const PROJECT_ROOT = path.resolve(__dirname, '..');

function resolveDataPath(relativeOrAbsPath) {
  return path.isAbsolute(relativeOrAbsPath)
    ? relativeOrAbsPath
    : path.join(PROJECT_ROOT, relativeOrAbsPath);
}

/**
 * Reads all rows from a named Excel worksheet as key-value objects using row 1 headers.
 */
async function readRowsFromExcelSheet(filePath = 'test-data/amazon_test_data.xlsx', sheetName) {
  const resolved = resolveDataPath(filePath);
  if (!fs.existsSync(resolved)) {
    throw new Error(`Excel test data file not found: ${resolved}`);
  }

  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.readFile(resolved);
  const worksheet = sheetName ? workbook.getWorksheet(sheetName) : workbook.worksheets[0];
  if (!worksheet) {
    throw new Error(`Worksheet "${sheetName || 'index 0'}" not found in Excel file: ${resolved}`);
  }

  const headerRow = worksheet.getRow(1);
  const headers = [];
  headerRow.eachCell((cell, colNumber) => {
    headers[colNumber] = String(cell.value || '').trim();
  });

  const rows = [];
  worksheet.eachRow((row, rowNumber) => {
    if (rowNumber === 1) return;
    const record = {};
    let hasValue = false;
    headers.forEach((header, colNumber) => {
      if (!header) return;
      const cell = row.getCell(colNumber);
      const val = cell.text !== undefined && cell.text !== '' ? cell.text : cell.value;
      const str = val === null || val === undefined ? '' : String(val).trim();
      if (str) hasValue = true;
      record[header] = str;
    });
    if (hasValue) {
      rows.push(record);
    }
  });

  return rows;
}

/**
 * Reads valid delivery pincode rows from an external Excel (.xlsx) file.
 */
async function readPincodesFromExcel(filePath = 'test-data/amazon_test_data.xlsx') {
  const resolved = resolveDataPath(filePath);
  if (!fs.existsSync(resolved)) {
    throw new Error(`Excel test data file not found: ${resolved}`);
  }

  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.readFile(resolved);
  const worksheet = workbook.worksheets[0];
  if (!worksheet) {
    throw new Error(`No worksheet found in Excel file: ${resolved}`);
  }

  const headerRow = worksheet.getRow(1);
  const headers = [];
  headerRow.eachCell((cell, colNumber) => {
    headers[colNumber] = String(cell.value || '').trim().toLowerCase();
  });

  const pincodeCol = headers.indexOf('pincode');
  const cityCol = headers.indexOf('city');
  if (pincodeCol === -1) {
    throw new Error(`Missing "pincode" column in Excel file: ${resolved}`);
  }

  const records = [];
  worksheet.eachRow((row, rowNumber) => {
    if (rowNumber === 1) return;
    const rawPin = row.getCell(pincodeCol).text || row.getCell(pincodeCol).value;
    const pincode = String(rawPin || '').trim();
    if (!pincode) return;
    const city =
      cityCol !== -1
        ? String(row.getCell(cityCol).text || row.getCell(cityCol).value || '').trim()
        : '';
    records.push({ pincode, city, source: 'excel' });
  });

  if (records.length === 0) {
    throw new Error(`No pincode rows found in Excel file: ${resolved}`);
  }
  return records;
}

/**
 * Reads test data (including validPincodes and scenario2..scenario5 sections) from an external JSON file.
 */
function readDataFromJson(filePath = 'test-data/amazon_test_data.json') {
  const resolved = resolveDataPath(filePath);
  if (!fs.existsSync(resolved)) {
    throw new Error(`JSON test data file not found: ${resolved}`);
  }

  const raw = fs.readFileSync(resolved, 'utf8');
  const parsed = JSON.parse(raw);

  if (!Array.isArray(parsed.validPincodes) || parsed.validPincodes.length === 0) {
    throw new Error(`JSON test data file is missing non-empty "validPincodes": ${resolved}`);
  }

  return {
    ...parsed,
    validPincodes: parsed.validPincodes.map((item) => ({
      pincode: String(item.pincode).trim(),
      city: String(item.city || '').trim(),
      source: 'json'
    }))
  };
}

module.exports = {
  readPincodesFromExcel,
  readRowsFromExcelSheet,
  readDataFromJson
};
