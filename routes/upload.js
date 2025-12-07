/**
 * File Upload Route Handler
 * 
 * This module handles file upload requests, processes them through Multer,
 * classifies the files, and returns classification results.
 * 
 * @module routes/upload
 */

const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { classifyFile } = require('../helpers/classifier');

const router = express.Router();

// Configuration constants
const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB limit
const UPLOAD_DIR = path.join(__dirname, '../uploads');

// Ensure uploads directory exists
if (!fs.existsSync(UPLOAD_DIR)) {
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
}

/**
 * Sanitizes filename to prevent directory traversal attacks
 * Removes path traversal sequences and dangerous characters
 * 
 * @param {string} filename - Original filename
 * @returns {string} Sanitized filename
 */
function sanitizeFilename(filename) {
  if (!filename || typeof filename !== 'string') {
    return 'unnamed_file';
  }
  
  // Remove path traversal sequences
  let sanitized = filename.replace(/\.\.[\/\\]/g, '');
  sanitized = sanitized.replace(/\.\./g, '');
  
  // Remove leading slashes, backslashes, and other dangerous characters
  sanitized = sanitized.replace(/^[\/\\]+/, '');
  
  // Remove any remaining path separators
  sanitized = sanitized.replace(/[\/\\]/g, '_');
  
  // Remove null bytes
  sanitized = sanitized.replace(/\0/g, '');
  
  // Remove leading/trailing whitespace and dangerous characters
  sanitized = sanitized.trim();
  sanitized = sanitized.replace(/^[<>:"|?*]+/, '');
  sanitized = sanitized.replace(/[<>:"|?*]+$/, '');
  
  // If filename is now empty or only whitespace, return default
  if (!sanitized || sanitized.trim().length === 0) {
    return 'unnamed_file';
  }
  
  // Limit filename length
  const ext = path.extname(sanitized);
  const name = path.basename(sanitized, ext);
  const maxNameLength = 200;
  
  if (name.length > maxNameLength) {
    sanitized = name.substring(0, maxNameLength) + ext;
  }
  
  return sanitized || 'unnamed_file';
}

/**
 * Configure Multer storage
 * Uses disk storage with sanitized filenames
 */
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, UPLOAD_DIR);
  },
  filename: function (req, file, cb) {
    // Sanitize the original filename
    const sanitized = sanitizeFilename(file.originalname);
    
    // Add timestamp to prevent filename collisions
    const timestamp = Date.now();
    const ext = path.extname(sanitized);
    const name = path.basename(sanitized, ext);
    const uniqueFilename = `${name}_${timestamp}${ext}`;
    
    cb(null, uniqueFilename);
  }
});

/**
 * Configure Multer upload middleware
 * Enforces file size limits and handles errors
 */
const upload = multer({
  storage: storage,
  limits: {
    fileSize: MAX_FILE_SIZE,
    files: 1 // Only accept one file at a time
  },
  fileFilter: function (req, file, cb) {
    // Accept all file types (no restrictions)
    // Validation happens during classification
    cb(null, true);
  }
});

/**
 * POST /upload
 * Handles file upload and classification
 * 
 * Request: multipart/form-data with 'file' field
 * Response: JSON with classification results or error
 */
router.post('/upload', upload.single('file'), (req, res) => {
  try {
    // Check if file was uploaded
    if (!req.file) {
      return res.status(400).json({
        success: false,
        error: 'No file uploaded',
        code: 'NO_FILE'
      });
    }
    
    // Extract file metadata
    const { 
      filename,        // Server-generated filename
      originalname,    // User's original filename
      mimetype,        // MIME type detected by Multer
      size            // File size in bytes
    } = req.file;
    
    // Classify the file
    const category = classifyFile(mimetype, originalname);
    
    // Return successful response with classification results
    res.status(200).json({
      success: true,
      filename: filename,
      originalName: originalname,
      category: category,
      mimeType: mimetype,
      size: size
    });
    
  } catch (error) {
    // Handle unexpected errors during classification
    console.error('Error during file classification:', error);
    
    // Clean up uploaded file if it exists
    if (req.file && req.file.path) {
      try {
        fs.unlinkSync(req.file.path);
      } catch (unlinkError) {
        console.error('Error deleting file after error:', unlinkError);
      }
    }
    
    res.status(500).json({
      success: false,
      error: 'Failed to process file',
      code: 'PROCESSING_ERROR'
    });
  }
});

/**
 * Error handling middleware for Multer errors
 * Handles file size limits and other upload errors
 */
router.use((error, req, res, next) => {
  if (error instanceof multer.MulterError) {
    // Handle Multer-specific errors
    if (error.code === 'LIMIT_FILE_SIZE') {
      return res.status(413).json({
        success: false,
        error: 'File too large. Maximum size is 10MB.',
        code: 'FILE_TOO_LARGE'
      });
    }
    
    if (error.code === 'LIMIT_FILE_COUNT') {
      return res.status(400).json({
        success: false,
        error: 'Too many files. Please upload one file at a time.',
        code: 'TOO_MANY_FILES'
      });
    }
    
    if (error.code === 'LIMIT_UNEXPECTED_FILE') {
      return res.status(400).json({
        success: false,
        error: 'Unexpected field name. Use "file" as the field name.',
        code: 'UNEXPECTED_FIELD'
      });
    }
    
    // Generic Multer error
    return res.status(400).json({
      success: false,
      error: error.message,
      code: 'UPLOAD_ERROR'
    });
  }
  
  // Handle other errors
  if (error) {
    console.error('Upload error:', error);
    return res.status(500).json({
      success: false,
      error: 'An error occurred during file upload',
      code: 'SERVER_ERROR'
    });
  }
  
  next();
});

// Export router and helper functions for testing
module.exports = {
  router,
  sanitizeFilename,
  MAX_FILE_SIZE,
  UPLOAD_DIR
};
