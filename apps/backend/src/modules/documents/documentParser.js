const fs = require('fs');
const path = require('path');
const logger = require('../../infrastructure/observability/logger');

async function parseDocument(filePath, mimeType) {
  const ext = path.extname(filePath).toLowerCase();

  try {
    if (mimeType === 'application/pdf' || ext === '.pdf') {
      return parsePDF(filePath);
    }
    if (mimeType === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' || ext === '.docx') {
      return parseDOCX(filePath);
    }
    if (ext === '.xlsx' || ext === '.xls' || mimeType?.includes('spreadsheet') || mimeType?.includes('excel')) {
      return parseXLSX(filePath);
    }
    if (ext === '.csv' || mimeType === 'text/csv') {
      return parseCSV(filePath);
    }
    // Default: plain text
    return parseTXT(filePath);
  } catch (err) {
    logger.error('Document parse error', { filePath, error: err.message });
    throw err;
  }
}

async function parsePDF(filePath) {
  const pdfParse = require('pdf-parse');
  const buffer = fs.readFileSync(filePath);
  const data = await pdfParse(buffer);
  return {
    text: data.text,
    pageCount: data.numpages,
    wordCount: data.text.split(/\s+/).filter(Boolean).length,
    metadata: { info: data.info },
  };
}

async function parseDOCX(filePath) {
  const mammoth = require('mammoth');
  const result = await mammoth.extractRawText({ path: filePath });
  return {
    text: result.value,
    pageCount: null,
    wordCount: result.value.split(/\s+/).filter(Boolean).length,
    metadata: { messages: result.messages },
  };
}

async function parseXLSX(filePath) {
  const XLSX = require('xlsx');
  const workbook = XLSX.readFile(filePath);
  const lines = [];

  for (const sheetName of workbook.SheetNames) {
    const sheet = workbook.Sheets[sheetName];
    const csv = XLSX.utils.sheet_to_csv(sheet);
    lines.push(`=== Sheet: ${sheetName} ===`);
    lines.push(csv);
  }

  const text = lines.join('\n');
  return {
    text,
    pageCount: workbook.SheetNames.length,
    wordCount: text.split(/\s+/).filter(Boolean).length,
    metadata: { sheets: workbook.SheetNames },
  };
}

async function parseCSV(filePath) {
  const content = fs.readFileSync(filePath, 'utf-8');
  return {
    text: content,
    pageCount: 1,
    wordCount: content.split(/\s+/).filter(Boolean).length,
    metadata: {},
  };
}

async function parseTXT(filePath) {
  const content = fs.readFileSync(filePath, 'utf-8');
  return {
    text: content,
    pageCount: 1,
    wordCount: content.split(/\s+/).filter(Boolean).length,
    metadata: {},
  };
}

module.exports = { parseDocument };
