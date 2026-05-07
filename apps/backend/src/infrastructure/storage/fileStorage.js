const fs = require('fs');
const path = require('path');
const config = require('../../config');
const logger = require('../observability/logger');

function ensureDir(dirPath) {
  if (!fs.existsSync(dirPath)) {
    fs.mkdirSync(dirPath, { recursive: true });
  }
}

function getUploadPath(filename) {
  ensureDir(config.storage.uploadDir);
  return path.resolve(config.storage.uploadDir, filename);
}

function getProcessedPath(filename) {
  ensureDir(config.storage.processedDir);
  return path.resolve(config.storage.processedDir, filename);
}

function getDatasetPath(filename) {
  ensureDir(config.storage.datasetExportDir);
  return path.resolve(config.storage.datasetExportDir, filename);
}

function deleteFile(filePath) {
  try {
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
      return true;
    }
  } catch (err) {
    logger.error('Failed to delete file', { filePath, error: err.message });
  }
  return false;
}

function readFile(filePath) {
  return fs.readFileSync(filePath);
}

function writeFile(filePath, content) {
  ensureDir(path.dirname(filePath));
  fs.writeFileSync(filePath, content, 'utf-8');
}

function getFileSize(filePath) {
  try {
    return fs.statSync(filePath).size;
  } catch {
    return 0;
  }
}

module.exports = {
  getUploadPath,
  getProcessedPath,
  getDatasetPath,
  deleteFile,
  readFile,
  writeFile,
  getFileSize,
  ensureDir,
};
