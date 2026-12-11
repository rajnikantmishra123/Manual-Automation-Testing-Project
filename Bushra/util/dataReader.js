const fs = require('node:fs');
const path = require('node:path');
const XLSX = require('xlsx');

const PROJECT_ROOT = path.join(__dirname, '..');

/**
 * Reads and parses a JSON test-data file relative to the project root.
 */
function readJsonData(relativePath) {
  const fullPath = path.join(PROJECT_ROOT, relativePath);
  return JSON.parse(fs.readFileSync(fullPath, 'utf8'));
}

/**
 * Reads the first sheet of an Excel (.xlsx) test-data file as row objects.
 */
function readExcelData(relativePath) {
  const fullPath = path.join(PROJECT_ROOT, relativePath);
  const workbook = XLSX.readFile(fullPath);
  const firstSheetName = workbook.SheetNames[0];
  return XLSX.utils.sheet_to_json(workbook.Sheets[firstSheetName]);
}

module.exports = {
  readJsonData,
  readExcelData,
};
