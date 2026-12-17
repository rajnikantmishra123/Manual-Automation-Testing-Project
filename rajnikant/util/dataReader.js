const fs = require('fs');
const path = require('path');
const XLSX = require('xlsx');

const TEST_DATA_DIR = path.join(__dirname, '..', 'TestData');
const PROJECT_ROOT = path.join(__dirname, '..');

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
 * Read test data from an Excel (.xlsx) file using a project-root-relative path.
 * @param {string} filePath - Example: 'TestData/addressData.xlsx'
 * @param {string} [sheetName] - Optional sheet name (defaults to first sheet)
 */
function readExcelData(filePath, sheetName) {
  if (typeof filePath !== 'string' || filePath.trim().length === 0) {
    throw new Error('Excel file path must be a non-empty string from the feature file.');
  }

  const resolvedPath = path.resolve(PROJECT_ROOT, filePath.trim());
  if (!fs.existsSync(resolvedPath)) {
    throw new Error(`Excel file not found at "${resolvedPath}". Check the path in the feature file.`);
  }
  if (!fs.statSync(resolvedPath).isFile()) {
    throw new Error(`Excel path "${resolvedPath}" is not a file.`);
  }

  const workbook = XLSX.readFile(resolvedPath);
  const targetSheet = sheetName || workbook.SheetNames[0];
  const worksheet = workbook.Sheets[targetSheet];
  if (!worksheet) {
    throw new Error(
      `Sheet "${targetSheet}" was not found in Excel file "${resolvedPath}".`
    );
  }

  return XLSX.utils.sheet_to_json(worksheet, { defval: '' });
}

module.exports = { readJsonData, readExcelData };
