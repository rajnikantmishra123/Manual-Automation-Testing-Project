const fs = require('node:fs');
const path = require('node:path');
const ExcelJS = require('exceljs');

const PROJECT_ROOT = path.resolve(__dirname, '..');
const DEFAULT_EXCEL_FILE = 'test-data/amazon_test_data.xlsx';
const DEFAULT_JSON_FILE = 'test-data/amazon_test_data.json';

function normalizeKey(key) {
  return String(key || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');
}

function extractCellText(cell) {
  if (!cell) return '';
  const raw = cell.value;
  if (raw === null || raw === undefined) {
    return cell.text ? String(cell.text).trim() : '';
  }
  if (typeof raw === 'object') {
    if (Array.isArray(raw.richText)) {
      return raw.richText.map((part) => part.text || '').join('').trim();
    }
    if ('result' in raw) {
      return raw.result === null || raw.result === undefined ? '' : String(raw.result).trim();
    }
    if ('text' in raw && raw.text !== undefined) {
      return String(raw.text).trim();
    }
    if (raw instanceof Date) {
      return raw.toISOString();
    }
  }
  if (cell.text !== undefined && cell.text !== '') {
    return String(cell.text).trim();
  }
  return String(raw).trim();
}

function resolveDataPath(relativeOrAbsPath) {
  const input = String(relativeOrAbsPath || '').trim();
  if (!input) {
    return path.join(PROJECT_ROOT, DEFAULT_EXCEL_FILE);
  }
  if (path.isAbsolute(input)) {
    return input;
  }
  const directPath = path.join(PROJECT_ROOT, input);
  if (fs.existsSync(directPath)) {
    return directPath;
  }
  const testDataPath = path.join(PROJECT_ROOT, 'test-data', input);
  if (fs.existsSync(testDataPath)) {
    return testDataPath;
  }
  return directPath;
}

function listExcelFilesInDir(dirPath) {
  if (!fs.existsSync(dirPath) || !fs.statSync(dirPath).isDirectory()) {
    return [];
  }
  return fs
    .readdirSync(dirPath, { withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => entry.name)
    .filter((name) => /\.(xlsx|xlsm)$/i.test(name) && !name.startsWith('~$'))
    .sort((a, b) => a.localeCompare(b))
    .map((name) => path.join(dirPath, name));
}

/**
 * Resolves one or more Excel file paths dynamically.
 * Supports:
 * - process.env.EXCEL_FILE / process.env.EXCEL_PATH override
 * - A single file path, comma/semicolon-separated paths, or an array of paths
 * - A folder path or 'ALL' / '*' to load all .xlsx/.xlsm files in test-data/
 */
function resolveExcelFilePaths(filePath) {
  const envOverride = String(process.env.EXCEL_FILE || process.env.EXCEL_PATH || '').trim();
  const isEnvOverride = Boolean(envOverride);
  const targetInput = envOverride || filePath || DEFAULT_EXCEL_FILE;

  const rawItems = Array.isArray(targetInput)
    ? targetInput
    : String(targetInput)
        .split(/[,;|]/)
        .map((item) => item.trim())
        .filter(Boolean);

  const resolvedFiles = [];
  for (const item of rawItems) {
    if (item === '*' || item.toUpperCase() === 'ALL') {
      const allInTestData = listExcelFilesInDir(path.join(PROJECT_ROOT, 'test-data'));
      if (allInTestData.length === 0) {
        throw new Error(`No Excel (.xlsx/.xlsm) files found in: ${path.join(PROJECT_ROOT, 'test-data')}`);
      }
      resolvedFiles.push(...allInTestData);
      continue;
    }

    const resolved = resolveDataPath(item);
    if (!fs.existsSync(resolved)) {
      throw new Error(`Excel test data file or folder not found: ${resolved}`);
    }

    if (fs.statSync(resolved).isDirectory()) {
      const filesInDir = listExcelFilesInDir(resolved);
      if (filesInDir.length === 0) {
        throw new Error(`No Excel (.xlsx/.xlsm) files found in directory: ${resolved}`);
      }
      resolvedFiles.push(...filesInDir);
    } else {
      resolvedFiles.push(resolved);
    }
  }

  return {
    files: [...new Set(resolvedFiles)],
    isEnvOverride
  };
}

function parseSheetNames(sheetNames) {
  if (!sheetNames) return [];
  if (Array.isArray(sheetNames)) {
    return sheetNames.map((s) => String(s || '').trim()).filter(Boolean);
  }
  return String(sheetNames)
    .split(/[,;|]/)
    .map((s) => s.trim())
    .filter(Boolean);
}

function resolveWorksheets(workbook, sheetNames, resolvedPath, allowFallbackToFirst = false) {
  const envSheets = String(process.env.EXCEL_SHEETS || process.env.EXCEL_SHEET || '').trim();
  const requested = parseSheetNames(envSheets || sheetNames);

  if (workbook.worksheets.length === 0) {
    throw new Error(`No worksheet found in Excel file: ${resolvedPath}`);
  }

  if (requested.length === 0) {
    return [workbook.worksheets[0]];
  }

  if (requested.length === 1 && (requested[0] === '*' || requested[0].toUpperCase() === 'ALL')) {
    return workbook.worksheets;
  }

  const matched = [];
  for (const name of requested) {
    const exact = workbook.getWorksheet(name);
    if (exact) {
      matched.push(exact);
      continue;
    }
    const normalizedTarget = normalizeKey(name);
    const fuzzy = workbook.worksheets.find((ws) => normalizeKey(ws.name) === normalizedTarget);
    if (fuzzy) {
      matched.push(fuzzy);
      continue;
    }
    if (!allowFallbackToFirst) {
      throw new Error(`Worksheet "${name}" not found in Excel file: ${resolvedPath}`);
    }
  }

  if (matched.length === 0 && allowFallbackToFirst) {
    return [workbook.worksheets[0]];
  }

  return matched;
}

/**
 * Wraps a row object so Object.keys(row) preserves the exact dynamic Excel headers,
 * while property lookups also resolve case-insensitively and across spaces/underscores.
 */
function createDynamicRowProxy(record) {
  const normalizedMap = new Map();
  for (const key of Object.keys(record)) {
    const norm = normalizeKey(key);
    if (norm && !normalizedMap.has(norm)) {
      normalizedMap.set(norm, key);
    }
  }

  return new Proxy(record, {
    get(target, prop, receiver) {
      if (typeof prop === 'symbol' || prop in target) {
        return Reflect.get(target, prop, receiver);
      }
      const matchedKey = normalizedMap.get(normalizeKey(prop));
      return matchedKey ? target[matchedKey] : undefined;
    },
    has(target, prop) {
      if (typeof prop === 'symbol' || prop in target) {
        return true;
      }
      return normalizedMap.has(normalizeKey(prop));
    }
  });
}

function getRowValue(row, candidates = []) {
  if (!row) return '';
  for (const candidate of candidates) {
    if (candidate in row && row[candidate] !== undefined && row[candidate] !== '') {
      return String(row[candidate]).trim();
    }
  }
  return '';
}

function extractWorksheetTable(worksheet) {
  let headerRowNumber = null;
  let headersByCol = new Map();

  // Dynamically locate the first non-empty row as the header row
  worksheet.eachRow({ includeEmpty: false }, (row, rowNumber) => {
    if (headerRowNumber !== null) return;
    const candidateHeaders = new Map();
    row.eachCell({ includeEmpty: false }, (cell, colNumber) => {
      const headerText = extractCellText(cell);
      if (headerText) {
        candidateHeaders.set(colNumber, headerText);
      }
    });
    if (candidateHeaders.size > 0) {
      headerRowNumber = rowNumber;
      headersByCol = candidateHeaders;
    }
  });

  if (headerRowNumber === null) {
    return { headers: [], rows: [] };
  }

  // Also include any populated data columns whose header cell was left blank
  worksheet.eachRow({ includeEmpty: false }, (row, rowNumber) => {
    if (rowNumber <= headerRowNumber) return;
    row.eachCell({ includeEmpty: false }, (cell, colNumber) => {
      if (!headersByCol.has(colNumber) && extractCellText(cell)) {
        headersByCol.set(colNumber, `Column_${colNumber}`);
      }
    });
  });

  const sortedCols = [...headersByCol.keys()].sort((a, b) => a - b);
  const headers = sortedCols.map((col) => headersByCol.get(col));
  const rows = [];

  worksheet.eachRow({ includeEmpty: false }, (row, rowNumber) => {
    if (rowNumber <= headerRowNumber) return;
    const record = {};
    let hasValue = false;

    for (const colNumber of sortedCols) {
      const header = headersByCol.get(colNumber);
      const value = extractCellText(row.getCell(colNumber));
      if (value) hasValue = true;
      record[header] = value;
    }

    if (hasValue) {
      rows.push(createDynamicRowProxy(record));
    }
  });

  return { headers, rows };
}

/**
 * Dynamically reads one or more Excel files and worksheets with any number of rows and columns.
 * Returns { files, sheets, headers, rowCount, columnCount, rows }.
 */
async function readDynamicExcel(filePath = DEFAULT_EXCEL_FILE, sheetNames) {
  const { files, isEnvOverride } = resolveExcelFilePaths(filePath);
  const allRows = [];
  const allHeaders = [];
  const headerSet = new Set();
  const sheetSummaries = [];

  for (const resolved of files) {
    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.readFile(resolved);
    const worksheets = resolveWorksheets(workbook, sheetNames, resolved, isEnvOverride);

    for (const worksheet of worksheets) {
      const { headers, rows } = extractWorksheetTable(worksheet);
      for (const h of headers) {
        if (!headerSet.has(h)) {
          headerSet.add(h);
          allHeaders.push(h);
        }
      }
      sheetSummaries.push({
        file: resolved,
        sheet: worksheet.name,
        headers,
        rowCount: rows.length,
        columnCount: headers.length
      });
      allRows.push(...rows);
    }
  }

  return {
    files,
    sheets: sheetSummaries,
    headers: allHeaders,
    rowCount: allRows.length,
    columnCount: allHeaders.length,
    rows: allRows
  };
}

/**
 * Reads all rows from one or more Excel files and worksheets as dynamic key-value objects.
 */
async function readRowsFromExcelSheet(filePath = DEFAULT_EXCEL_FILE, sheetNames) {
  const result = await readDynamicExcel(filePath, sheetNames);
  return result.rows;
}

/**
 * Reads all Excel (.xlsx/.xlsm) files inside a directory dynamically.
 */
async function readAllExcelFilesInFolder(folderPath = 'test-data', sheetNames = '*') {
  return readDynamicExcel(folderPath, sheetNames);
}

/**
 * Reads valid delivery pincode rows dynamically from one or more Excel files/sheets.
 * Adapts to changing column names (e.g. "pincode", "Pin Code", "ZIP") or single-column sheets.
 */
async function readPincodesFromExcel(filePath = DEFAULT_EXCEL_FILE, sheetNames) {
  const { files, isEnvOverride } = resolveExcelFilePaths(filePath);
  const records = [];

  for (const resolved of files) {
    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.readFile(resolved);
    const worksheets = resolveWorksheets(workbook, sheetNames, resolved, isEnvOverride);

    for (const worksheet of worksheets) {
      const { headers, rows } = extractWorksheetTable(worksheet);
      if (headers.length === 0 || rows.length === 0) continue;

      const pincodeHeader =
        headers.find((h) => ['pincode', 'pin', 'zipcode', 'postalcode'].includes(normalizeKey(h))) ||
        (headers.length === 1 ? headers[0] : null);

      if (!pincodeHeader) {
        throw new Error(
          `Missing "pincode" column in worksheet "${worksheet.name}" of Excel file: ${resolved}`
        );
      }

      const cityHeader = headers.find((h) =>
        ['city', 'location', 'place', 'cityname'].includes(normalizeKey(h))
      );

      for (const row of rows) {
        const pincode = String(row[pincodeHeader] || '').trim();
        if (!pincode) continue;
        const city = cityHeader ? String(row[cityHeader] || '').trim() : '';
        records.push({
          pincode,
          city,
          sheet: worksheet.name,
          file: path.basename(resolved),
          source: 'excel'
        });
      }
    }
  }

  if (records.length === 0) {
    throw new Error(`No pincode rows found in Excel file(s): ${files.join(', ')}`);
  }
  return records;
}

/**
 * Reads test data (including validPincodes and scenario2..scenario5 sections) from an external JSON file.
 */
function readDataFromJson(filePath = DEFAULT_JSON_FILE) {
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

if (require.main === module) {
  const cliFile = process.argv[2] || process.env.EXCEL_FILE || DEFAULT_EXCEL_FILE;
  const cliSheets = process.argv[3] || process.env.EXCEL_SHEETS || '*';
  readDynamicExcel(cliFile, cliSheets)
    .then((result) => {
      console.log('Files:', result.files);
      console.log('Sheets:', result.sheets);
      console.log(`Total Columns (${result.columnCount}):`, result.headers);
      console.log(`Total Rows: ${result.rowCount}`);
      console.log('Rows:', result.rows);
    })
    .catch((err) => {
      console.error(err.message);
      process.exit(1);
    });
}

module.exports = {
  readDynamicExcel,
  readRowsFromExcelSheet,
  readAllExcelFilesInFolder,
  readPincodesFromExcel,
  readDataFromJson,
  getRowValue
};
