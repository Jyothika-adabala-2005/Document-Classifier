/**
 * File Classification Helper
 * 
 * This module provides functionality to classify files based on their MIME types
 * and file extensions. It categorizes files into predefined groups for easy
 * identification and organization.
 * 
 * @module helpers/classifier
 */

const path = require('path');

/**
 * Category mapping for MIME types
 * Maps MIME type patterns to their corresponding categories
 */
const MIME_CATEGORIES = {
  // Image files
  'image/': 'Image',
  
  // PDF files
  'application/pdf': 'PDF',
  
  // Document files
  'application/msword': 'Document',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 'Document',
  'application/rtf': 'Document',
  'text/plain': 'Document',
  
  // Presentation files
  'application/vnd.ms-powerpoint': 'Presentation',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation': 'Presentation',
  
  // Spreadsheet files
  'application/vnd.ms-excel': 'Spreadsheet',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': 'Spreadsheet',
  'text/csv': 'Spreadsheet',
  
  // Audio files
  'audio/': 'Audio',
  
  // Video files
  'video/': 'Video',
  
  // Compressed files
  'application/zip': 'Compressed',
  'application/x-rar-compressed': 'Compressed',
  'application/x-7z-compressed': 'Compressed',
  'application/gzip': 'Compressed',
  'application/x-tar': 'Compressed'
};

/**
 * Extension to category mapping (fallback when MIME type is unavailable)
 * Maps file extensions to their corresponding categories
 */
const EXTENSION_CATEGORIES = {
  // Image extensions
  'jpg': 'Image', 'jpeg': 'Image', 'png': 'Image', 'gif': 'Image',
  'bmp': 'Image', 'svg': 'Image', 'webp': 'Image', 'ico': 'Image',
  
  // PDF extension
  'pdf': 'PDF',
  
  // Document extensions
  'doc': 'Document', 'docx': 'Document', 'txt': 'Document',
  'rtf': 'Document', 'odt': 'Document',
  
  // Presentation extensions
  'ppt': 'Presentation', 'pptx': 'Presentation', 'odp': 'Presentation',
  
  // Spreadsheet extensions
  'xls': 'Spreadsheet', 'xlsx': 'Spreadsheet', 'csv': 'Spreadsheet',
  'ods': 'Spreadsheet',
  
  // Audio extensions
  'mp3': 'Audio', 'wav': 'Audio', 'ogg': 'Audio', 'flac': 'Audio',
  'aac': 'Audio', 'm4a': 'Audio', 'wma': 'Audio',
  
  // Video extensions
  'mp4': 'Video', 'avi': 'Video', 'mkv': 'Video', 'mov': 'Video',
  'wmv': 'Video', 'flv': 'Video', 'webm': 'Video', 'mpeg': 'Video',
  
  // Compressed extensions
  'zip': 'Compressed', 'rar': 'Compressed', '7z': 'Compressed',
  'gz': 'Compressed', 'tar': 'Compressed', 'bz2': 'Compressed'
};

/**
 * Classifies a file based on its MIME type with fallback to extension
 * 
 * This function implements a two-tier classification strategy:
 * 1. Primary: MIME type pattern matching (most reliable)
 * 2. Fallback: File extension matching (when MIME type is unavailable)
 * 
 * @param {string} mimeType - The MIME type of the file (e.g., 'image/png')
 * @param {string} filename - The filename including extension (e.g., 'document.pdf')
 * @returns {string} The category of the file (Image, PDF, Document, etc.)
 * 
 * @example
 * classifyFile('image/png', 'photo.png') // Returns: 'Image'
 * classifyFile('application/pdf', 'report.pdf') // Returns: 'PDF'
 * classifyFile('', 'unknown.mp3') // Returns: 'Audio' (fallback to extension)
 * classifyFile('unknown/type', 'file.xyz') // Returns: 'Others'
 */
function classifyFile(mimeType, filename) {
  // Handle edge cases: null, undefined, or empty values
  if (!mimeType && !filename) {
    return 'Others';
  }
  
  // Normalize MIME type (convert to lowercase and trim)
  const normalizedMime = mimeType ? String(mimeType).toLowerCase().trim() : '';
  
  // Primary classification: MIME type matching
  if (normalizedMime) {
    // Check for exact MIME type match
    if (MIME_CATEGORIES[normalizedMime]) {
      return MIME_CATEGORIES[normalizedMime];
    }
    
    // Check for wildcard MIME type patterns (e.g., 'image/*', 'audio/*')
    for (const [mimePattern, category] of Object.entries(MIME_CATEGORIES)) {
      if (mimePattern.endsWith('/') && normalizedMime.startsWith(mimePattern)) {
        return category;
      }
    }
  }
  
  // Fallback classification: Extension-based matching
  if (filename) {
    const ext = path.extname(String(filename)).toLowerCase().slice(1); // Remove leading dot
    if (ext && EXTENSION_CATEGORIES[ext]) {
      return EXTENSION_CATEGORIES[ext];
    }
  }
  
  // Default: Unknown file type
  return 'Others';
}

/**
 * Gets all supported MIME types for a given category
 * Useful for validation and testing purposes
 * 
 * @param {string} category - The category name (e.g., 'Image', 'PDF')
 * @returns {string[]} Array of MIME types for the category
 */
function getMimeTypesForCategory(category) {
  return Object.entries(MIME_CATEGORIES)
    .filter(([_, cat]) => cat === category)
    .map(([mime, _]) => mime);
}

/**
 * Gets all supported extensions for a given category
 * Useful for validation and testing purposes
 * 
 * @param {string} category - The category name (e.g., 'Image', 'PDF')
 * @returns {string[]} Array of file extensions for the category
 */
function getExtensionsForCategory(category) {
  return Object.entries(EXTENSION_CATEGORIES)
    .filter(([_, cat]) => cat === category)
    .map(([ext, _]) => ext);
}

/**
 * Gets all available categories
 * 
 * @returns {string[]} Array of all category names
 */
function getAllCategories() {
  return ['Image', 'PDF', 'Document', 'Presentation', 'Spreadsheet', 
          'Audio', 'Video', 'Compressed', 'Others'];
}

// Export functions
module.exports = {
  classifyFile,
  getMimeTypesForCategory,
  getExtensionsForCategory,
  getAllCategories
};
