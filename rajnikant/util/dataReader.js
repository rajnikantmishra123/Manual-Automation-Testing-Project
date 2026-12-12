const fs = require('fs');
const path = require('path');
const XLSX = require('xlsx');

const TEST_DATA_DIR = path.join(__dirname, '..', 'TestData');

/**
 * Read test data from a JSON file inside the TestData/ folder.
 * @param {string} fileName - Example: 'addressData.json'
 */
function readJsonData(fileName) {
  const filePath = path.join(TEST_DATA_DIR, fileName);
  const raw = fs.readFileSync(filePath, 'utf-8');
  return JSON.parse(raw);
}

/**
 * Read test data from an Excel (.xlsx) file inside the TestData/ folder.
 * @param {string} fileName - Example: 'addressData.xlsx'
 * @param {string} [sheetName] - Optional sheet name (defaults to first sheet)
 */
function readExcelData(fileName, sheetName) {
  const filePath = path.join(TEST_DATA_DIR, fileName);
  const workbook = XLSX.readFile(filePath);
  const targetSheet = sheetName || workbook.SheetNames[0];
  const worksheet = workbook.Sheets[targetSheet];
  return XLSX.utils.sheet_to_json(worksheet, { defval: '' });
}

module.exports = { readJsonData, readExcelData };
