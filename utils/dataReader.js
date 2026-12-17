const fs = require('node:fs');
const path = require('node:path');
const XLSX = require('xlsx');

const PROJECT_ROOT = path.join(__dirname, '..');

/**
 * Resolves a test-data file path supplied from a feature file.
 * Supports absolute paths, TEST_DATA_DIR overrides, and project-relative paths.
 */
function resolveDataFilePath(filePath) {
  if (!filePath || !String(filePath).trim()) {
    throw new Error('Test data file path must be provided from the feature file.');
  }

  const trimmed = String(filePath).trim();
  const baseDir = process.env.TEST_DATA_DIR ? path.resolve(process.env.TEST_DATA_DIR) : PROJECT_ROOT;
  let fullPath = path.isAbsolute(trimmed)
    ? path.normalize(trimmed)
    : path.resolve(baseDir, trimmed);

  if (!fs.existsSync(fullPath) && !path.isAbsolute(trimmed) && !/[\\/]/.test(trimmed)) {
    const dataFallback = path.resolve(baseDir, 'data', trimmed);
    if (fs.existsSync(dataFallback)) {
      fullPath = dataFallback;
    }
  }

  if (!fs.existsSync(fullPath)) {
    throw new Error(`Test data file not found: ${fullPath}`);
  }

  return fullPath;
}

/**
 * Reads and parses a JSON test-data file.
 */
function readJsonData(filePath) {
  const fullPath = resolveDataFilePath(filePath);
  return JSON.parse(fs.readFileSync(fullPath, 'utf8'));
}

/**
 * Reads an Excel (.xlsx/.xls) test-data sheet as row objects.
 * Defaults to the first sheet when sheetName is omitted.
 */
function readExcelData(filePath, sheetName) {
  const fullPath = resolveDataFilePath(filePath);
  const workbook = XLSX.readFile(fullPath);
  const targetSheet = sheetName || workbook.SheetNames[0];

  if (!targetSheet || !workbook.Sheets[targetSheet]) {
    throw new Error(
      `Excel sheet "${targetSheet}" not found in ${fullPath}. Available sheets: ${workbook.SheetNames.join(', ')}`
    );
  }

  return XLSX.utils.sheet_to_json(workbook.Sheets[targetSheet]);
}

/**
 * Reads JSON or Excel test data dynamically based on file extension.
 */
function readTestData(filePath, sheetName) {
  const ext = path.extname(String(filePath || '')).toLowerCase();
  if (ext === '.json') {
    return readJsonData(filePath);
  }
  if (ext === '.xlsx' || ext === '.xls') {
    return readExcelData(filePath, sheetName);
  }
  throw new Error(`Unsupported test data file extension "${ext}" for path: ${filePath}`);
}

module.exports = {
  resolveDataFilePath,
  readJsonData,
  readExcelData,
  readTestData,
};
