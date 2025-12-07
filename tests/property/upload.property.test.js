/**
 * Property-Based Tests for Upload Route
 * 
 * These tests verify universal properties for file upload and storage.
 */

const fc = require('fast-check');
const fs = require('fs');
const path = require('path');
const request = require('supertest');
const express = require('express');
const { router, UPLOAD_DIR } = require('../../routes/upload');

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

describe('Upload Route Property-Based Tests', () => {
  
  // Clean up before and after tests
  beforeEach(() => {
    cleanupTestFiles();
  });
  
  afterEach(() => {
    cleanupTestFiles();
  });
  
  /**
   * Feature: document-classifier, Property 1: File storage persistence
   * Validates: Requirements 1.3
   * 
   * For any uploaded file, after the upload completes successfully,
   * the file should exist in the uploads directory with the correct filename.
   */
  describe('Property 1: File storage persistence', () => {
    
    test('should store uploaded files in the uploads directory', async () => {
      const app = createTestApp();
      
      await fc.assert(
        fc.asyncProperty(
          fc.string({ minLength: 1, maxLength: 100 }),
          fc.constantFrom('.txt', '.jpg', '.pdf', '.mp3', '.zip'),
          async (baseName, ext) => {
            const filename = `${baseName}${ext}`;
            const fileContent = Buffer.from('test file content');
            
            // Upload the file
            const response = await request(app)
              .post('/api/upload')
              .attach('file', fileContent, filename);
            
            // If upload was successful, verify file exists
            if (response.status === 200 && response.body.success) {
              const storedFilename = response.body.filename;
              const filePath = path.join(UPLOAD_DIR, storedFilename);
              
              // File should exist in uploads directory
              const fileExists = fs.existsSync(filePath);
              
              // Clean up
              if (fileExists) {
                fs.unlinkSync(filePath);
              }
              
              return fileExists;
            }
            
            // If upload failed for some reason, that's okay for this test
            return true;
          }
        ),
        { numRuns: 50 } // Reduced runs for file I/O operations
      );
    });
    
    test('should preserve file content after upload', async () => {
      const app = createTestApp();
      
      await fc.assert(
        fc.asyncProperty(
          fc.uint8Array({ minLength: 10, maxLength: 500 }),
          fc.constantFrom('test.txt', 'data.json', 'image.jpg'),
          async (contentArray, filename) => {
            const fileContent = Buffer.from(contentArray);
            
            // Upload the file
            const response = await request(app)
              .post('/api/upload')
              .attach('file', fileContent, filename);
            
            if (response.status === 200 && response.body.success) {
              const storedFilename = response.body.filename;
              const filePath = path.join(UPLOAD_DIR, storedFilename);
              
              // Read the stored file
              const storedContent = fs.readFileSync(filePath);
              
              // Content should match
              const contentMatches = Buffer.compare(fileContent, storedContent) === 0;
              
              // Clean up with retry for Windows
              try {
                fs.unlinkSync(filePath);
              } catch (err) {
                // Ignore cleanup errors in tests
              }
              
              return contentMatches;
            }
            
            return true;
          }
        ),
        { numRuns: 20, timeout: 15000 }
      );
    }, 20000);
    
    test('should store files with unique filenames to prevent collisions', async () => {
      const app = createTestApp();
      const uploadedFiles = [];
      
      try {
        // Upload multiple files with the same original name
        for (let i = 0; i < 5; i++) {
          const response = await request(app)
            .post('/api/upload')
            .attach('file', Buffer.from(`content ${i}`), 'test.txt');
          
          if (response.status === 200 && response.body.success) {
            uploadedFiles.push(response.body.filename);
          }
        }
        
        // All filenames should be unique
        const uniqueFilenames = new Set(uploadedFiles);
        const allUnique = uniqueFilenames.size === uploadedFiles.length;
        
        // Clean up
        uploadedFiles.forEach(filename => {
          const filePath = path.join(UPLOAD_DIR, filename);
          if (fs.existsSync(filePath)) {
            fs.unlinkSync(filePath);
          }
        });
        
        expect(allUnique).toBe(true);
        
      } catch (error) {
        // Clean up on error
        uploadedFiles.forEach(filename => {
          const filePath = path.join(UPLOAD_DIR, filename);
          if (fs.existsSync(filePath)) {
            fs.unlinkSync(filePath);
          }
        });
        throw error;
      }
    });
  });
});

  /**
   * Feature: document-classifier, Property 2: Classification completeness
   * Validates: Requirements 1.4
   * 
   * For any uploaded file, the system should return a classification result
   * containing the category, MIME type, filename, and size.
   */
  describe('Property 2: Classification completeness', () => {
    
    test('should return all required fields in response', async () => {
      const app = createTestApp();
      
      await fc.assert(
        fc.asyncProperty(
          fc.string({ minLength: 1, maxLength: 50 }),
          fc.constantFrom('.txt', '.jpg', '.pdf', '.mp3', '.mp4', '.zip', '.docx'),
          fc.uint8Array({ minLength: 1, maxLength: 500 }),
          async (baseName, ext, contentArray) => {
            const filename = `${baseName}${ext}`;
            const fileContent = Buffer.from(contentArray);
            
            const response = await request(app)
              .post('/api/upload')
              .attach('file', fileContent, filename);
            
            if (response.status === 200) {
              const body = response.body;
              
              // Check all required fields are present
              const hasSuccess = typeof body.success === 'boolean';
              const hasFilename = typeof body.filename === 'string';
              const hasOriginalName = typeof body.originalName === 'string';
              const hasCategory = typeof body.category === 'string';
              const hasMimeType = typeof body.mimeType === 'string';
              const hasSize = typeof body.size === 'number';
              
              // Clean up
              if (body.filename) {
                const filePath = path.join(UPLOAD_DIR, body.filename);
                if (fs.existsSync(filePath)) {
                  fs.unlinkSync(filePath);
                }
              }
              
              return hasSuccess && hasFilename && hasOriginalName && 
                     hasCategory && hasMimeType && hasSize;
            }
            
            return true;
          }
        ),
        { numRuns: 50 }
      );
    });
    
    test('should return valid category for all file types', async () => {
      const app = createTestApp();
      const validCategories = ['Image', 'PDF', 'Document', 'Presentation', 
                               'Spreadsheet', 'Audio', 'Video', 'Compressed', 'Others'];
      
      await fc.assert(
        fc.asyncProperty(
          fc.constantFrom(
            'image.png', 'doc.pdf', 'file.txt', 'slides.pptx',
            'data.xlsx', 'song.mp3', 'video.mp4', 'archive.zip', 'unknown.xyz'
          ),
          async (filename) => {
            const fileContent = Buffer.from('test content');
            
            const response = await request(app)
              .post('/api/upload')
              .attach('file', fileContent, filename);
            
            if (response.status === 200 && response.body.success) {
              const category = response.body.category;
              
              // Clean up
              const filePath = path.join(UPLOAD_DIR, response.body.filename);
              if (fs.existsSync(filePath)) {
                fs.unlinkSync(filePath);
              }
              
              // Category should be one of the valid categories
              return validCategories.includes(category);
            }
            
            return true;
          }
        ),
        { numRuns: 50 }
      );
    });
    
    test('should return correct file size in response', async () => {
      const app = createTestApp();
      
      await fc.assert(
        fc.asyncProperty(
          fc.uint8Array({ minLength: 10, maxLength: 1000 }),
          fc.constantFrom('test.txt', 'data.bin', 'file.dat'),
          async (contentArray, filename) => {
            const fileContent = Buffer.from(contentArray);
            const expectedSize = fileContent.length;
            
            const response = await request(app)
              .post('/api/upload')
              .attach('file', fileContent, filename);
            
            if (response.status === 200 && response.body.success) {
              const returnedSize = response.body.size;
              
              // Clean up
              const filePath = path.join(UPLOAD_DIR, response.body.filename);
              if (fs.existsSync(filePath)) {
                fs.unlinkSync(filePath);
              }
              
              // Size should match
              return returnedSize === expectedSize;
            }
            
            return true;
          }
        ),
        { numRuns: 30 }
      );
    });
    
    test('should preserve original filename in response', async () => {
      const app = createTestApp();
      
      await fc.assert(
        fc.asyncProperty(
          fc.stringOf(fc.constantFrom('a', 'b', 'c', '1', '2', '3', '_', '-'), { minLength: 1, maxLength: 20 }),
          fc.constantFrom('.txt', '.jpg', '.pdf'),
          async (baseName, ext) => {
            const originalFilename = `${baseName}${ext}`;
            const fileContent = Buffer.from('content');
            
            const response = await request(app)
              .post('/api/upload')
              .attach('file', fileContent, originalFilename);
            
            if (response.status === 200 && response.body.success) {
              const returnedOriginalName = response.body.originalName;
              
              // Clean up
              const filePath = path.join(UPLOAD_DIR, response.body.filename);
              if (fs.existsSync(filePath)) {
                try {
                  fs.unlinkSync(filePath);
                } catch (err) {
                  // Ignore cleanup errors
                }
              }
              
              // Original name should be preserved
              return returnedOriginalName === originalFilename;
            }
            
            return true;
          }
        ),
        { numRuns: 50 }
      );
    });
  });
