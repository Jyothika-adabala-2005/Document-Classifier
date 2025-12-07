/**
 * Unit Tests for Upload Route
 * 
 * These tests verify specific upload scenarios and response formats.
 */

const fs = require('fs');
const path = require('path');
const request = require('supertest');
const express = require('express');
const { router, sanitizeFilename, UPLOAD_DIR } = require('../../routes/upload');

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
      try {
        if (fs.statSync(filePath).isFile()) {
          fs.unlinkSync(filePath);
        }
      } catch (err) {
        // Ignore errors on Windows file locking
        if (err.code !== 'EPERM' && err.code !== 'EBUSY') {
          throw err;
        }
      }
    });
  }
}

describe('Upload Route Unit Tests', () => {
  
  beforeEach(() => {
    cleanupTestFiles();
  });
  
  afterEach(() => {
    cleanupTestFiles();
  });
  
  describe('POST /upload - Successful uploads', () => {
    
    test('should successfully upload a text file', async () => {
      const app = createTestApp();
      const fileContent = Buffer.from('Hello, World!');
      
      const response = await request(app)
        .post('/api/upload')
        .attach('file', fileContent, 'test.txt');
      
      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.filename).toBeDefined();
      expect(response.body.originalName).toBe('test.txt');
      expect(response.body.category).toBe('Document');
      expect(response.body.mimeType).toBeDefined();
      expect(response.body.size).toBe(fileContent.length);
      
      // Clean up
      const filePath = path.join(UPLOAD_DIR, response.body.filename);
      if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
      }
    });
    
    test('should successfully upload an image file', async () => {
      const app = createTestApp();
      const fileContent = Buffer.from('fake image data');
      
      const response = await request(app)
        .post('/api/upload')
        .attach('file', fileContent, 'photo.jpg');
      
      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.category).toBe('Image');
      
      // Clean up
      const filePath = path.join(UPLOAD_DIR, response.body.filename);
      if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
      }
    });
    
    test('should successfully upload a PDF file', async () => {
      const app = createTestApp();
      const fileContent = Buffer.from('fake pdf data');
      
      const response = await request(app)
        .post('/api/upload')
        .attach('file', fileContent, 'document.pdf');
      
      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.category).toBe('PDF');
      
      // Clean up
      const filePath = path.join(UPLOAD_DIR, response.body.filename);
      if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
      }
    });
  });
  
  describe('POST /upload - Error cases', () => {
    
    test('should return error when no file is uploaded', async () => {
      const app = createTestApp();
      
      const response = await request(app)
        .post('/api/upload')
        .send({});
      
      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
      expect(response.body.error).toBeDefined();
      expect(response.body.error).toContain('No file');
    });
    
    test('should return error for oversized file', async () => {
      const app = createTestApp();
      const oversizedContent = Buffer.alloc(11 * 1024 * 1024); // 11MB (over 10MB limit)
      
      const response = await request(app)
        .post('/api/upload')
        .attach('file', oversizedContent, 'large.bin');
      
      expect(response.status).toBe(413);
      expect(response.body.success).toBe(false);
      expect(response.body.error).toBeDefined();
    });
  });
  
  describe('Response format structure', () => {
    
    test('should return correct response structure for successful upload', async () => {
      const app = createTestApp();
      const fileContent = Buffer.from('test');
      
      const response = await request(app)
        .post('/api/upload')
        .attach('file', fileContent, 'test.txt');
      
      expect(response.body).toHaveProperty('success');
      expect(response.body).toHaveProperty('filename');
      expect(response.body).toHaveProperty('originalName');
      expect(response.body).toHaveProperty('category');
      expect(response.body).toHaveProperty('mimeType');
      expect(response.body).toHaveProperty('size');
      
      expect(typeof response.body.success).toBe('boolean');
      expect(typeof response.body.filename).toBe('string');
      expect(typeof response.body.originalName).toBe('string');
      expect(typeof response.body.category).toBe('string');
      expect(typeof response.body.mimeType).toBe('string');
      expect(typeof response.body.size).toBe('number');
      
      // Clean up
      const filePath = path.join(UPLOAD_DIR, response.body.filename);
      if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
      }
    });
    
    test('should return correct error response structure', async () => {
      const app = createTestApp();
      
      const response = await request(app)
        .post('/api/upload')
        .send({});
      
      expect(response.body).toHaveProperty('success');
      expect(response.body).toHaveProperty('error');
      expect(response.body.success).toBe(false);
      expect(typeof response.body.error).toBe('string');
    });
  });
  
  describe('sanitizeFilename function', () => {
    
    test('should remove path traversal sequences', () => {
      expect(sanitizeFilename('../../../etc/passwd')).not.toContain('..');
      expect(sanitizeFilename('..\\..\\windows\\system32')).not.toContain('..');
    });
    
    test('should remove path separators', () => {
      const sanitized = sanitizeFilename('/etc/passwd');
      expect(sanitized).not.toMatch(/^[\/\\]/);
    });
    
    test('should handle null and undefined', () => {
      expect(sanitizeFilename(null)).toBe('unnamed_file');
      expect(sanitizeFilename(undefined)).toBe('unnamed_file');
      expect(sanitizeFilename('')).toBe('unnamed_file');
    });
    
    test('should preserve safe filenames', () => {
      const safe = 'document.pdf';
      const sanitized = sanitizeFilename(safe);
      expect(sanitized).toContain('.pdf');
    });
    
    test('should remove null bytes', () => {
      const malicious = 'file\0.txt';
      const sanitized = sanitizeFilename(malicious);
      expect(sanitized).not.toContain('\0');
    });
    
    test('should limit filename length', () => {
      const longName = 'a'.repeat(300) + '.txt';
      const sanitized = sanitizeFilename(longName);
      expect(sanitized.length).toBeLessThan(250);
    });
  });
  
  describe('File storage', () => {
    
    test('should store file in uploads directory', async () => {
      const app = createTestApp();
      const fileContent = Buffer.from('test content');
      
      const response = await request(app)
        .post('/api/upload')
        .attach('file', fileContent, 'test.txt');
      
      expect(response.status).toBe(200);
      
      const filePath = path.join(UPLOAD_DIR, response.body.filename);
      expect(fs.existsSync(filePath)).toBe(true);
      
      // Clean up
      fs.unlinkSync(filePath);
    });
    
    test('should preserve file content', async () => {
      const app = createTestApp();
      const fileContent = Buffer.from('important data');
      
      const response = await request(app)
        .post('/api/upload')
        .attach('file', fileContent, 'data.txt');
      
      const filePath = path.join(UPLOAD_DIR, response.body.filename);
      const storedContent = fs.readFileSync(filePath);
      
      expect(Buffer.compare(fileContent, storedContent)).toBe(0);
      
      // Clean up
      fs.unlinkSync(filePath);
    });
  });
});
