const fs = require('node:fs');
const path = require('node:path');
const XLSX = require('xlsx');

const projectRoot = path.resolve(__dirname, '..');

function normalizeText(value) {
  return String(value == null ? '' : value).replace(/\s+/g, ' ').trim();
}

function readExcelRows(filePath) {
  if (typeof filePath !== 'string' || !filePath.trim()) {
    throw new TypeError('An Excel file path must be provided as a non-empty string');
  }

  const configuredPath = filePath.trim();
  const resolvedPath = path.isAbsolute(configuredPath)
    ? path.normalize(configuredPath)
    : path.resolve(projectRoot, configuredPath);

  if (!fs.existsSync(resolvedPath)) {
    throw new Error(
      `Excel file not found: "${configuredPath}" (resolved path: "${resolvedPath}")`
    );
  }

  if (!fs.statSync(resolvedPath).isFile()) {
    throw new Error(`Excel path is not a file: "${resolvedPath}"`);
  }

  if (!/\.(?:xls|xlsx|xlsm)$/i.test(resolvedPath)) {
    throw new TypeError(
      `Excel file must have a .xls, .xlsx, or .xlsm extension: "${resolvedPath}"`
    );
  }

  let workbook;
  try {
    workbook = XLSX.readFile(resolvedPath);
  } catch (error) {
    throw new Error(
      `Unable to read Excel file "${resolvedPath}": ${error.message}`
    );
  }

  const sheetName = workbook.SheetNames[0];
  if (!sheetName) {
    throw new Error(`Excel workbook has no worksheets: "${resolvedPath}"`);
  }

  return XLSX.utils.sheet_to_json(workbook.Sheets[sheetName], {
    defval: '',
  });
}

function toSlug(value) {
  return normalizeText(value)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function formatDate(date = new Date(), format = 'YYYY-MM-DD') {
  const value = date instanceof Date ? date : new Date(date);
  if (Number.isNaN(value.getTime())) {
    throw new TypeError('A valid date is required');
  }

  const parts = {
    YYYY: String(value.getFullYear()),
    MM: String(value.getMonth() + 1).padStart(2, '0'),
    DD: String(value.getDate()).padStart(2, '0'),
    HH: String(value.getHours()).padStart(2, '0'),
    mm: String(value.getMinutes()).padStart(2, '0'),
    ss: String(value.getSeconds()).padStart(2, '0'),
  };

  return format.replace(/YYYY|MM|DD|HH|mm|ss/g, (token) => parts[token]);
}

function randomInteger(min, max) {
  if (!Number.isInteger(min) || !Number.isInteger(max) || min > max) {
    throw new RangeError('min and max must be integers with min <= max');
  }
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function randomString(length = 8, characters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789') {
  if (!Number.isInteger(length) || length < 0) {
    throw new RangeError('length must be a non-negative integer');
  }
  if (!characters) {
    throw new TypeError('characters must not be empty');
  }

  let result = '';
  for (let index = 0; index < length; index++) {
    result += characters[randomInteger(0, characters.length - 1)];
  }
  return result;
}

function randomItem(items) {
  if (!Array.isArray(items) || items.length === 0) {
    throw new TypeError('items must be a non-empty array');
  }
  return items[randomInteger(0, items.length - 1)];
}

function generateRandomEmail(prefix = 'test') {
  return `${toSlug(prefix) || 'test'}-${randomString(8).toLowerCase()}@example.com`;
}

function generateRandomTestData(overrides = {}) {
  return {
    name: `Test User ${randomString(6)}`,
    email: generateRandomEmail('test'),
    phone: `9${randomInteger(100000000, 999999999)}`,
    postalCode: String(randomInteger(100000, 999999)),
    timestamp: formatDate(),
    ...overrides,
  };
}

function parseRupeePrice(value) {
  const match = String(value == null ? '' : value).match(/₹([\d,]+(?:\.\d+)?)/);
  return match ? Number(match[1].replace(/,/g, '')) : null;
}

function extractRupeePrices(text) {
  return String(text == null ? '' : text)
    .split(/\r?\n/)
    .map(parseRupeePrice)
    .filter((price) => price !== null && Number.isFinite(price) && price > 0);
}

module.exports = {
  readExcelRows,
  normalizeText,
  toSlug,
  formatDate,
  randomInteger,
  randomString,
  randomItem,
  generateRandomEmail,
  generateRandomTestData,
  parseRupeePrice,
  extractRupeePrices,
};
