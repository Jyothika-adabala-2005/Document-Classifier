/**
 * Property-Based Tests for File Classifier
 * 
 * These tests use fast-check to verify universal properties that should hold
 * across all valid inputs. Each test runs 100+ iterations with randomly
 * generated data to ensure correctness.
 */

const fc = require('fast-check');
const { classifyFile } = require('../../helpers/classifier');

describe('Classifier Property-Based Tests', () => {
  
  /**
   * Feature: document-classifier, Property 4: MIME type classification correctness
   * Validates: Requirements 2.3, 2.5, 2.6, 2.7, 2.8, 2.9, 2.10, 2.11
   * 
   * For any MIME type, the classifier should return the correct category
   * according to the defined mapping rules.
   */
  describe('Property 4: MIME type classification correctness', () => {
    
    test('should classify all image MIME types as "Image"', () => {
      fc.assert(
        fc.property(
          // Generate random image MIME types
          fc.oneof(
            fc.constant('image/png'),
            fc.constant('image/jpeg'),
            fc.constant('image/gif'),
            fc.constant('image/bmp'),
            fc.constant('image/svg+xml'),
            fc.constant('image/webp'),
            // Generate arbitrary image/* MIME types
            fc.string().map(subtype => `image/${subtype}`)
          ),
          fc.string(), // Random filename
          (mimeType, filename) => {
            const category = classifyFile(mimeType, filename);
            return category === 'Image';
          }
        ),
        { numRuns: 100 }
      );
    });
    
    test('should classify PDF MIME type as "PDF"', () => {
      fc.assert(
        fc.property(
          fc.constant('application/pdf'),
          fc.string(), // Random filename
          (mimeType, filename) => {
            const category = classifyFile(mimeType, filename);
            return category === 'PDF';
          }
        ),
        { numRuns: 100 }
      );
    });
    
    test('should classify document MIME types as "Document"', () => {
      fc.assert(
        fc.property(
          fc.oneof(
            fc.constant('application/msword'),
            fc.constant('application/vnd.openxmlformats-officedocument.wordprocessingml.document'),
            fc.constant('application/rtf'),
            fc.constant('text/plain')
          ),
          fc.string(), // Random filename
          (mimeType, filename) => {
            const category = classifyFile(mimeType, filename);
            return category === 'Document';
          }
        ),
        { numRuns: 100 }
      );
    });
    
    test('should classify presentation MIME types as "Presentation"', () => {
      fc.assert(
        fc.property(
          fc.oneof(
            fc.constant('application/vnd.ms-powerpoint'),
            fc.constant('application/vnd.openxmlformats-officedocument.presentationml.presentation')
          ),
          fc.string(), // Random filename
          (mimeType, filename) => {
            const category = classifyFile(mimeType, filename);
            return category === 'Presentation';
          }
        ),
        { numRuns: 100 }
      );
    });
    
    test('should classify spreadsheet MIME types as "Spreadsheet"', () => {
      fc.assert(
        fc.property(
          fc.oneof(
            fc.constant('application/vnd.ms-excel'),
            fc.constant('application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'),
            fc.constant('text/csv')
          ),
          fc.string(), // Random filename
          (mimeType, filename) => {
            const category = classifyFile(mimeType, filename);
            return category === 'Spreadsheet';
          }
        ),
        { numRuns: 100 }
      );
    });
    
    test('should classify all audio MIME types as "Audio"', () => {
      fc.assert(
        fc.property(
          fc.oneof(
            fc.constant('audio/mpeg'),
            fc.constant('audio/wav'),
            fc.constant('audio/ogg'),
            // Generate arbitrary audio/* MIME types
            fc.string().map(subtype => `audio/${subtype}`)
          ),
          fc.string(), // Random filename
          (mimeType, filename) => {
            const category = classifyFile(mimeType, filename);
            return category === 'Audio';
          }
        ),
        { numRuns: 100 }
      );
    });
    
    test('should classify all video MIME types as "Video"', () => {
      fc.assert(
        fc.property(
          fc.oneof(
            fc.constant('video/mp4'),
            fc.constant('video/avi'),
            fc.constant('video/quicktime'),
            // Generate arbitrary video/* MIME types
            fc.string().map(subtype => `video/${subtype}`)
          ),
          fc.string(), // Random filename
          (mimeType, filename) => {
            const category = classifyFile(mimeType, filename);
            return category === 'Video';
          }
        ),
        { numRuns: 100 }
      );
    });
    
    test('should classify compressed file MIME types as "Compressed"', () => {
      fc.assert(
        fc.property(
          fc.oneof(
            fc.constant('application/zip'),
            fc.constant('application/x-rar-compressed'),
            fc.constant('application/x-7z-compressed'),
            fc.constant('application/gzip'),
            fc.constant('application/x-tar')
          ),
          fc.string(), // Random filename
          (mimeType, filename) => {
            const category = classifyFile(mimeType, filename);
            return category === 'Compressed';
          }
        ),
        { numRuns: 100 }
      );
    });
    
    test('should classify unknown MIME types as "Others"', () => {
      fc.assert(
        fc.property(
          // Generate random MIME types that don't match known patterns
          fc.string().filter(s => 
            !s.startsWith('image/') &&
            !s.startsWith('audio/') &&
            !s.startsWith('video/') &&
            s !== 'application/pdf' &&
            !s.includes('msword') &&
            !s.includes('powerpoint') &&
            !s.includes('excel') &&
            !s.includes('openxmlformats') &&
            s !== 'application/rtf' &&
            s !== 'text/plain' &&
            s !== 'text/csv' &&
            s !== 'application/zip' &&
            s !== 'application/x-rar-compressed' &&
            s !== 'application/x-7z-compressed' &&
            s !== 'application/gzip' &&
            s !== 'application/x-tar'
          ),
          fc.string(), // Random filename without known extensions
          (mimeType, filename) => {
            const category = classifyFile(mimeType, filename);
            return category === 'Others';
          }
        ),
        { numRuns: 100 }
      );
    });
    
    test('should handle MIME type case insensitivity', () => {
      fc.assert(
        fc.property(
          fc.constantFrom(
            'IMAGE/PNG', 'Image/Jpeg', 'APPLICATION/PDF',
            'AUDIO/MPEG', 'VIDEO/MP4', 'application/ZIP'
          ),
          fc.string(),
          (mimeType, filename) => {
            const category = classifyFile(mimeType, filename);
            // Should still classify correctly despite case variations
            return ['Image', 'PDF', 'Audio', 'Video', 'Compressed'].includes(category);
          }
        ),
        { numRuns: 100 }
      );
    });
  });
});

  /**
   * Feature: document-classifier, Property 3: Extension-based fallback
   * Validates: Requirements 2.2
   * 
   * For any file with an unknown or missing MIME type, the classifier should
   * use the file extension to determine the category.
   */
  describe('Property 3: Extension-based fallback', () => {
    
    test('should use extension when MIME type is empty', () => {
      fc.assert(
        fc.property(
          fc.constantFrom(
            'test.jpg', 'document.pdf', 'audio.mp3', 'video.mp4',
            'archive.zip', 'sheet.xlsx', 'presentation.pptx', 'file.txt'
          ),
          (filename) => {
            const category = classifyFile('', filename);
            // Should classify based on extension, not return 'Others'
            return category !== 'Others';
          }
        ),
        { numRuns: 100 }
      );
    });
    
    test('should use extension when MIME type is null', () => {
      fc.assert(
        fc.property(
          fc.constantFrom(
            'image.png', 'doc.docx', 'sound.wav', 'movie.avi',
            'compressed.rar', 'data.csv', 'slides.ppt'
          ),
          (filename) => {
            const category = classifyFile(null, filename);
            return category !== 'Others';
          }
        ),
        { numRuns: 100 }
      );
    });
    
    test('should use extension when MIME type is undefined', () => {
      fc.assert(
        fc.property(
          fc.constantFrom(
            'photo.jpeg', 'report.pdf', 'track.ogg', 'clip.mkv',
            'backup.7z', 'table.xls', 'deck.pptx'
          ),
          (filename) => {
            const category = classifyFile(undefined, filename);
            return category !== 'Others';
          }
        ),
        { numRuns: 100 }
      );
    });
    
    test('should use extension when MIME type is unknown', () => {
      fc.assert(
        fc.property(
          fc.tuple(
            fc.constantFrom('unknown/type', 'application/x-unknown', 'text/x-custom'),
            fc.constantFrom('.jpg', '.pdf', '.mp3', '.mp4', '.zip', '.docx', '.pptx')
          ),
          ([unknownMime, ext]) => {
            const filename = `file${ext}`;
            const category = classifyFile(unknownMime, filename);
            // Should fallback to extension and classify correctly
            return category !== 'Others';
          }
        ),
        { numRuns: 100 }
      );
    });
    
    test('should classify by extension for all image extensions', () => {
      fc.assert(
        fc.property(
          fc.constantFrom('jpg', 'jpeg', 'png', 'gif', 'bmp', 'svg', 'webp'),
          (ext) => {
            const filename = `image.${ext}`;
            const category = classifyFile('', filename);
            return category === 'Image';
          }
        ),
        { numRuns: 100 }
      );
    });
    
    test('should classify by extension for all audio extensions', () => {
      fc.assert(
        fc.property(
          fc.constantFrom('mp3', 'wav', 'ogg', 'flac', 'aac', 'm4a'),
          (ext) => {
            const filename = `audio.${ext}`;
            const category = classifyFile('', filename);
            return category === 'Audio';
          }
        ),
        { numRuns: 100 }
      );
    });
    
    test('should classify by extension for all video extensions', () => {
      fc.assert(
        fc.property(
          fc.constantFrom('mp4', 'avi', 'mkv', 'mov', 'wmv', 'flv', 'webm'),
          (ext) => {
            const filename = `video.${ext}`;
            const category = classifyFile('', filename);
            return category === 'Video';
          }
        ),
        { numRuns: 100 }
      );
    });
    
    test('should classify by extension for all document extensions', () => {
      fc.assert(
        fc.property(
          fc.constantFrom('doc', 'docx', 'txt', 'rtf', 'odt'),
          (ext) => {
            const filename = `document.${ext}`;
            const category = classifyFile('', filename);
            return category === 'Document';
          }
        ),
        { numRuns: 100 }
      );
    });
    
    test('should classify by extension for all compressed extensions', () => {
      fc.assert(
        fc.property(
          fc.constantFrom('zip', 'rar', '7z', 'gz', 'tar', 'bz2'),
          (ext) => {
            const filename = `archive.${ext}`;
            const category = classifyFile('', filename);
            return category === 'Compressed';
          }
        ),
        { numRuns: 100 }
      );
    });
    
    test('should handle extension case insensitivity', () => {
      fc.assert(
        fc.property(
          fc.constantFrom(
            'file.JPG', 'file.PNG', 'file.PDF', 'file.MP3',
            'file.MP4', 'file.ZIP', 'file.DOCX'
          ),
          (filename) => {
            const category = classifyFile('', filename);
            // Should classify correctly despite uppercase extensions
            return category !== 'Others';
          }
        ),
        { numRuns: 100 }
      );
    });
    
    test('should return Others for unknown extensions', () => {
      fc.assert(
        fc.property(
          fc.string().filter(s => s.length > 0 && !s.includes('.')),
          (randomExt) => {
            const filename = `file.${randomExt}xyz123unknown`;
            const category = classifyFile('', filename);
            return category === 'Others';
          }
        ),
        { numRuns: 100 }
      );
    });
  });
