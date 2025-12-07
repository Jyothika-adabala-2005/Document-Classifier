/**
 * Property-Based Tests for Security Features
 * 
 * These tests verify security properties like filename sanitization
 * and file size limits.
 */

const fc = require('fast-check');
const fs = require('fs');
const path = require('path');
const request = require('supertest');
const express = require('express');
const { router, sanitizeFilename, UPLOAD_DIR, MAX_FILE_SIZE } = require('../../routes/upload');

// Create a test Express app
function createTestApp() {
  const app = express();
  app.use('/api', router);
  return app;
}

// Helper to clean up test files
function cleanupTestFiles() {
  if (fs.existsSync(UPLOAD_DIR)) {
    const files = fs.readdirSync(UPLOAD_DIR);
    files.forEach(file => {
      const filePath = path.join(UPLOAD_DIR, file);
      if (fs.statSync(filePath).isFile()) {
        fs.unlinkSync(filePath);
      }
    });
  }
}

describe('Security Property-Based Tests', () => {
  
  beforeEach(() => {
    cleanupTestFiles();
  });
  
  afterEach(() => {
    cleanupTestFiles();
  });
  
  /**
   * Feature: document-classifier, Property 7: Filename sanitization
   * Validates: Requirements 6.3
   * 
   * For any filename containing path traversal sequences (../, ..\, etc.)
   * or special characters, the system should sanitize the filename to
   * prevent directory traversal attacks.
   */
  describe('Property 7: Filename sanitization', () => {
    
    test('should remove path traversal sequences from filenames', () => {
      fc.assert(
        fc.property(
          fc.constantFrom(
            '../../../etc/passwd',
            '..\\..\\windows\\system32',
            'file/../../../secret.txt',
            '..\\..\\config.ini',
            'normal/../../../etc/shadow'
          ),
          (maliciousFilename) => {
            const sanitized = sanitizeFilename(maliciousFilename);
            
            // Should not contain ../ or ..\
            const hasTraversal = sanitized.includes('../') || sanitized.includes('..\\');
            const hasDoubleDot = sanitized.includes('..');
            
            return !hasTraversal && !hasDoubleDot;
          }
        ),
        { numRuns: 100 }
      );
    });
    
    test('should remove path separators from filenames', () => {
      fc.assert(
        fc.property(
          fc.constantFrom(
            '/etc/passwd',
            '\\windows\\system32\\file.txt',
            'path/to/file.txt',
            'folder\\subfolder\\document.pdf'
          ),
          (filenameWithPath) => {
            const sanitized = sanitizeFilename(filenameWithPath);
            
            // Should not contain / or \ (except in extension)
            const pathSeparators = sanitized.split('.')[0].match(/[\/\\]/g);
            
            return !pathSeparators || pathSeparators.length === 0;
          }
        ),
        { numRuns: 100 }
      );
    });
    
    test('should remove null bytes from filenames', () => {
      fc.assert(
        fc.property(
          fc.string().map(s => s + '\0' + 'malicious.txt'),
          (filenameWithNull) => {
            const sanitized = sanitizeFilename(filenameWithNull);
            
            // Should not contain null bytes
            return !sanitized.includes('\0');
          }
        ),
        { numRuns: 100 }
      );
    });
    
    test('should handle empty or null filenames gracefully', () => {
      fc.assert(
        fc.property(
          fc.constantFrom('', null, undefined),
          (invalidFilename) => {
            const sanitized = sanitizeFilename(invalidFilename);
            
            // Should return a default filename
            return typeof sanitized === 'string' && sanitized.length > 0;
          }
        ),
        { numRuns: 100 }
      );
    });
    
    test('should preserve safe filenames', () => {
      fc.assert(
        fc.property(
          fc.constantFrom(
            'document.pdf',
            'image_2024.jpg',
            'my-file.txt',
            'data_export.csv'
          ),
          (safeFilename) => {
            const sanitized = sanitizeFilename(safeFilename);
            
            // Safe filenames should remain largely unchanged
            // (may have timestamp added during upload)
            const ext = path.extname(safeFilename);
            return sanitized.includes(ext);
          }
        ),
        { numRuns: 100 }
      );
    });
    
    test('should prevent directory traversal in uploaded files', async () => {
      const app = createTestApp();
      
      await fc.assert(
        fc.asyncProperty(
          fc.constantFrom(
            '../../../malicious.txt',
            '..\\..\\evil.exe',
            'file/../../../secret.pdf'
          ),
          async (maliciousFilename) => {
            const fileContent = Buffer.from('test content');
            
            const response = await request(app)
              .post('/api/upload')
              .attach('file', fileContent, maliciousFilename);
            
            if (response.status === 200 && response.body.success) {
              const storedFilename = response.body.filename;
              const filePath = path.join(UPLOAD_DIR, storedFilename);
              
              // File should be in uploads directory, not traversed elsewhere
              const isInUploadsDir = filePath.startsWith(UPLOAD_DIR);
              
              // Stored filename should not contain traversal sequences
              const hasTraversal = storedFilename.includes('../') || 
                                   storedFilename.includes('..\\') ||
                                   storedFilename.includes('..');
              
              // Clean up
              if (fs.existsSync(filePath)) {
                fs.unlinkSync(filePath);
              }
              
              return isInUploadsDir && !hasTraversal;
            }
            
            return true;
          }
        ),
        { numRuns: 50 }
      );
    });
    
    test('should limit filename length', () => {
      fc.assert(
        fc.property(
          fc.string({ minLength: 300, maxLength: 500 }),
          (longFilename) => {
            const sanitized = sanitizeFilename(longFilename + '.txt');
            
            // Sanitized filename should be reasonably short
            return sanitized.length < 250;
          }
        ),
        { numRuns: 100 }
      );
    });
  });
  
  /**
   * Feature: document-classifier, Property 6: File size limit enforcement
   * Validates: Requirements 6.2
   * 
   * For any file exceeding the configured size limit, the upload handler
   * should reject the file and return an error message.
   */
  describe('Property 6: File size limit enforcement', () => {
    
    test('should reject files exceeding size limit', async () => {
      const app = createTestApp();
      
      // Create a file larger than MAX_FILE_SIZE
      const oversizedContent = Buffer.alloc(MAX_FILE_SIZE + 1024); // 1KB over limit
      
      const response = await request(app)
        .post('/api/upload')
        .attach('file', oversizedContent, 'large_file.bin');
      
      // Should return error status
      expect(response.status).toBe(413);
      expect(response.body.success).toBe(false);
      expect(response.body.error).toBeDefined();
    });
    
    test('should accept files within size limit', async () => {
      const app = createTestApp();
      
      // Create a file smaller than MAX_FILE_SIZE
      const validContent = Buffer.alloc(1024); // 1KB file
      
      const response = await request(app)
        .post('/api/upload')
        .attach('file', validContent, 'small_file.bin');
      
      // Should succeed
      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      
      // Clean up
      if (response.body.filename) {
        const filePath = path.join(UPLOAD_DIR, response.body.filename);
        if (fs.existsSync(filePath)) {
          fs.unlinkSync(filePath);
        }
      }
    });
    
    test('should reject all files over limit regardless of type', async () => {
      const app = createTestApp();
      
      await fc.assert(
        fc.asyncProperty(
          fc.constantFrom('.txt', '.jpg', '.pdf', '.mp3', '.zip'),
          async (ext) => {
            const oversizedContent = Buffer.alloc(MAX_FILE_SIZE + 100);
            const filename = `large_file${ext}`;
            
            const response = await request(app)
              .post('/api/upload')
              .attach('file', oversizedContent, filename);
            
            // All should be rejected
            return response.status === 413 && response.body.success === false;
          }
        ),
        { numRuns: 20 } // Reduced for large file operations
      );
    });
  });
  
  /**
   * Feature: document-classifier, Property 8: Invalid upload rejection
   * Validates: Requirements 6.5
   * 
   * For any invalid or malicious upload attempt, the system should reject
   * the upload and return an appropriate error message.
   */
  describe('Property 8: Invalid upload rejection', () => {
    
    test('should reject upload with no file', async () => {
      const app = createTestApp();
      
      const response = await request(app)
        .post('/api/upload')
        .send({});
      
      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
      expect(response.body.error).toBeDefined();
    });
    
    test('should return error message for all invalid uploads', async () => {
      const app = createTestApp();
      
      await fc.assert(
        fc.asyncProperty(
          fc.constantFrom(
            null,
            undefined,
            ''
          ),
          async (invalidData) => {
            const response = await request(app)
              .post('/api/upload')
              .send({ file: invalidData });
            
            // Should return error with message
            return response.body.success === false && 
                   typeof response.body.error === 'string' &&
                   response.body.error.length > 0;
          }
        ),
        { numRuns: 50 }
      );
    });
  });
});
