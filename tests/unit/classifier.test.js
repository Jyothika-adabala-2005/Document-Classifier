/**
 * Unit Tests for File Classifier
 * 
 * These tests verify specific examples and edge cases for the classification logic.
 */

const { 
  classifyFile, 
  getMimeTypesForCategory,
  getExtensionsForCategory,
  getAllCategories 
} = require('../../helpers/classifier');

describe('Classifier Unit Tests', () => {
  
  describe('classifyFile - MIME type classification', () => {
    
    test('should classify image/png as Image', () => {
      expect(classifyFile('image/png', 'test.png')).toBe('Image');
    });
    
    test('should classify image/jpeg as Image', () => {
      expect(classifyFile('image/jpeg', 'photo.jpg')).toBe('Image');
    });
    
    test('should classify application/pdf as PDF', () => {
      expect(classifyFile('application/pdf', 'document.pdf')).toBe('PDF');
    });
    
    test('should classify text/plain as Document', () => {
      expect(classifyFile('text/plain', 'readme.txt')).toBe('Document');
    });
    
    test('should classify application/msword as Document', () => {
      expect(classifyFile('application/msword', 'report.doc')).toBe('Document');
    });
    
    test('should classify DOCX as Document', () => {
      expect(classifyFile(
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        'report.docx'
      )).toBe('Document');
    });
    
    test('should classify PowerPoint as Presentation', () => {
      expect(classifyFile('application/vnd.ms-powerpoint', 'slides.ppt')).toBe('Presentation');
    });
    
    test('should classify PPTX as Presentation', () => {
      expect(classifyFile(
        'application/vnd.openxmlformats-officedocument.presentationml.presentation',
        'slides.pptx'
      )).toBe('Presentation');
    });
    
    test('should classify Excel as Spreadsheet', () => {
      expect(classifyFile('application/vnd.ms-excel', 'data.xls')).toBe('Spreadsheet');
    });
    
    test('should classify XLSX as Spreadsheet', () => {
      expect(classifyFile(
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'data.xlsx'
      )).toBe('Spreadsheet');
    });
    
    test('should classify text/csv as Spreadsheet', () => {
      expect(classifyFile('text/csv', 'data.csv')).toBe('Spreadsheet');
    });
    
    test('should classify audio/mpeg as Audio', () => {
      expect(classifyFile('audio/mpeg', 'song.mp3')).toBe('Audio');
    });
    
    test('should classify audio/wav as Audio', () => {
      expect(classifyFile('audio/wav', 'sound.wav')).toBe('Audio');
    });
    
    test('should classify video/mp4 as Video', () => {
      expect(classifyFile('video/mp4', 'movie.mp4')).toBe('Video');
    });
    
    test('should classify video/quicktime as Video', () => {
      expect(classifyFile('video/quicktime', 'clip.mov')).toBe('Video');
    });
    
    test('should classify application/zip as Compressed', () => {
      expect(classifyFile('application/zip', 'archive.zip')).toBe('Compressed');
    });
    
    test('should classify application/x-rar-compressed as Compressed', () => {
      expect(classifyFile('application/x-rar-compressed', 'archive.rar')).toBe('Compressed');
    });
    
    test('should classify application/gzip as Compressed', () => {
      expect(classifyFile('application/gzip', 'file.gz')).toBe('Compressed');
    });
  });
  
  describe('classifyFile - Extension fallback', () => {
    
    test('should use .jpg extension when MIME type is empty', () => {
      expect(classifyFile('', 'photo.jpg')).toBe('Image');
    });
    
    test('should use .pdf extension when MIME type is null', () => {
      expect(classifyFile(null, 'document.pdf')).toBe('PDF');
    });
    
    test('should use .mp3 extension when MIME type is undefined', () => {
      expect(classifyFile(undefined, 'song.mp3')).toBe('Audio');
    });
    
    test('should use .docx extension when MIME type is unknown', () => {
      expect(classifyFile('unknown/type', 'report.docx')).toBe('Document');
    });
    
    test('should use .zip extension when MIME type is missing', () => {
      expect(classifyFile('', 'archive.zip')).toBe('Compressed');
    });
  });
  
  describe('classifyFile - Edge cases', () => {
    
    test('should return Others for null MIME type and null filename', () => {
      expect(classifyFile(null, null)).toBe('Others');
    });
    
    test('should return Others for undefined MIME type and undefined filename', () => {
      expect(classifyFile(undefined, undefined)).toBe('Others');
    });
    
    test('should return Others for empty MIME type and empty filename', () => {
      expect(classifyFile('', '')).toBe('Others');
    });
    
    test('should return Others for unknown MIME type and no extension', () => {
      expect(classifyFile('unknown/type', 'file')).toBe('Others');
    });
    
    test('should return Others for unknown MIME type and unknown extension', () => {
      expect(classifyFile('unknown/type', 'file.xyz123')).toBe('Others');
    });
    
    test('should handle MIME type with whitespace', () => {
      expect(classifyFile('  image/png  ', 'test.png')).toBe('Image');
    });
    
    test('should handle uppercase MIME type', () => {
      expect(classifyFile('IMAGE/PNG', 'test.png')).toBe('Image');
    });
    
    test('should handle mixed case MIME type', () => {
      expect(classifyFile('Application/PDF', 'doc.pdf')).toBe('PDF');
    });
    
    test('should handle uppercase extension', () => {
      expect(classifyFile('', 'photo.JPG')).toBe('Image');
    });
    
    test('should handle mixed case extension', () => {
      expect(classifyFile('', 'document.PdF')).toBe('PDF');
    });
    
    test('should handle filename without extension', () => {
      expect(classifyFile('', 'README')).toBe('Others');
    });
    
    test('should handle filename with multiple dots', () => {
      expect(classifyFile('', 'my.file.name.pdf')).toBe('PDF');
    });
    
    test('should handle hidden files with extension', () => {
      expect(classifyFile('', '.hidden.jpg')).toBe('Image');
    });
  });
  
  describe('Helper functions', () => {
    
    test('getMimeTypesForCategory should return MIME types for Image', () => {
      const mimes = getMimeTypesForCategory('Image');
      expect(mimes).toContain('image/');
      expect(mimes.length).toBeGreaterThan(0);
    });
    
    test('getMimeTypesForCategory should return MIME types for PDF', () => {
      const mimes = getMimeTypesForCategory('PDF');
      expect(mimes).toContain('application/pdf');
    });
    
    test('getExtensionsForCategory should return extensions for Image', () => {
      const exts = getExtensionsForCategory('Image');
      expect(exts).toContain('jpg');
      expect(exts).toContain('png');
      expect(exts.length).toBeGreaterThan(0);
    });
    
    test('getExtensionsForCategory should return extensions for Audio', () => {
      const exts = getExtensionsForCategory('Audio');
      expect(exts).toContain('mp3');
      expect(exts).toContain('wav');
    });
    
    test('getAllCategories should return all category names', () => {
      const categories = getAllCategories();
      expect(categories).toContain('Image');
      expect(categories).toContain('PDF');
      expect(categories).toContain('Document');
      expect(categories).toContain('Presentation');
      expect(categories).toContain('Spreadsheet');
      expect(categories).toContain('Audio');
      expect(categories).toContain('Video');
      expect(categories).toContain('Compressed');
      expect(categories).toContain('Others');
      expect(categories.length).toBe(9);
    });
  });
});
