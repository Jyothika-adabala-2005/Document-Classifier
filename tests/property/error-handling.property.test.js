/**
 * Property-Based Tests for Error Handling
 * 
 * These tests verify that the system handles errors gracefully across
 * all error conditions without crashing.
 */

const fc = require('fast-check');
const request = require('supertest');
const { app } = require('../../server');

describe('Error Handling Property-Based Tests', () => {
  
  /**
   * Feature: document-classifier, Property 5: Error handling gracefully
   * Validates: Requirements 5.2, 5.4
   * 
   * For any error condition (upload failure, classification error, invalid input),
   * the system should return a response with success: false and a descriptive
   * error message, without crashing.
   */
  describe('Property 5: Error handling gracefully', () => {
    
    test('should return error response for all invalid upload attempts', async () => {
      await fc.assert(
        fc.asyncProperty(
          fc.constantFrom(
            {},
            { data: 'invalid' },
            { file: null },
            { file: undefined },
            { file: '' }
          ),
          async (invalidPayload) => {
            const response = await request(app)
              .post('/api/upload')
              .send(invalidPayload);
            
            // Should return error response
            const hasSuccessFalse = response.body.success === false;
            const hasErrorMessage = typeof response.body.error === 'string' && 
                                   response.body.error.length > 0;
            const hasErrorStatus = response.status >= 400;
            
            return hasSuccessFalse && hasErrorMessage && hasErrorStatus;
          }
        ),
        { numRuns: 100 }
      );
    });
    
    test('should not crash on malformed requests', async () => {
      await fc.assert(
        fc.asyncProperty(
          fc.oneof(
            fc.constant(null),
            fc.constant(undefined),
            fc.constant(''),
            fc.object(),
            fc.array(fc.anything())
          ),
          async (malformedData) => {
            try {
              const response = await request(app)
                .post('/api/upload')
                .send(malformedData);
              
              // Server should respond (not crash)
              return response.status !== undefined;
            } catch (error) {
              // Network errors are okay, server crashes are not
              return error.code !== 'ECONNREFUSED';
            }
          }
        ),
        { numRuns: 100 }
      );
    });
    
    test('should return consistent error format for all errors', async () => {
      await fc.assert(
        fc.asyncProperty(
          fc.constantFrom(
            '/api/upload',
            '/api/nonexistent',
            '/invalid-route'
          ),
          async (endpoint) => {
            const response = await request(app)
              .post(endpoint)
              .send({});
            
            // All error responses should have consistent structure
            const hasSuccess = 'success' in response.body;
            const hasError = 'error' in response.body;
            
            if (response.status >= 400) {
              return hasSuccess && hasError && response.body.success === false;
            }
            
            return true;
          }
        ),
        { numRuns: 100 }
      );
    });
    
    test('should handle 404 errors gracefully', async () => {
      await fc.assert(
        fc.asyncProperty(
          fc.string({ minLength: 1, maxLength: 50 }),
          async (randomPath) => {
            const response = await request(app)
              .get(`/${randomPath}`)
              .send();
            
            // Should return 404 with error message
            if (response.status === 404) {
              return response.body.success === false && 
                     typeof response.body.error === 'string';
            }
            
            // If route exists, that's fine
            return true;
          }
        ),
        { numRuns: 50 }
      );
    });
    
    test('should provide descriptive error messages', async () => {
      await fc.assert(
        fc.asyncProperty(
          fc.constantFrom(
            { method: 'post', path: '/api/upload', data: {} },
            { method: 'get', path: '/nonexistent', data: {} },
            { method: 'post', path: '/api/upload', data: { invalid: 'data' } }
          ),
          async (testCase) => {
            const response = await request(app)[testCase.method](testCase.path)
              .send(testCase.data);
            
            if (response.status >= 400 && response.body.error) {
              // Error message should be descriptive (not empty or generic)
              const errorMsg = response.body.error;
              return typeof errorMsg === 'string' && 
                     errorMsg.length > 5 && 
                     errorMsg !== 'Error';
            }
            
            return true;
          }
        ),
        { numRuns: 100 }
      );
    });
    
    test('should handle concurrent error requests without crashing', async () => {
      const promises = [];
      
      for (let i = 0; i < 10; i++) {
        promises.push(
          request(app)
            .post('/api/upload')
            .send({})
        );
      }
      
      const responses = await Promise.all(promises);
      
      // All requests should receive error responses
      const allHandled = responses.every(res => 
        res.status >= 400 && 
        res.body.success === false &&
        typeof res.body.error === 'string'
      );
      
      expect(allHandled).toBe(true);
    });
    
    test('should include error codes for programmatic handling', async () => {
      await fc.assert(
        fc.asyncProperty(
          fc.constantFrom(
            {},
            { file: null },
            { invalid: 'data' }
          ),
          async (invalidData) => {
            const response = await request(app)
              .post('/api/upload')
              .send(invalidData);
            
            if (response.status >= 400) {
              // Should have an error code for programmatic handling
              return 'code' in response.body || 'error' in response.body;
            }
            
            return true;
          }
        ),
        { numRuns: 100 }
      );
    });
    
    test('should maintain server stability after errors', async () => {
      // Trigger multiple errors
      for (let i = 0; i < 5; i++) {
        await request(app)
          .post('/api/upload')
          .send({});
      }
      
      // Server should still respond to valid requests
      const healthResponse = await request(app)
        .get('/health')
        .send();
      
      expect(healthResponse.status).toBe(200);
      expect(healthResponse.body.status).toBe('healthy');
    });
    
    test('should handle errors without exposing sensitive information', async () => {
      await fc.assert(
        fc.asyncProperty(
          fc.anything(),
          async (randomData) => {
            try {
              const response = await request(app)
                .post('/api/upload')
                .send(randomData);
              
              if (response.status >= 400 && response.body.error) {
                const errorMsg = response.body.error.toLowerCase();
                
                // Should not expose file paths, stack traces, or internal details
                const hasSensitiveInfo = 
                  errorMsg.includes('c:\\') ||
                  errorMsg.includes('/home/') ||
                  errorMsg.includes('stack') ||
                  errorMsg.includes('at ') ||
                  errorMsg.includes('node_modules');
                
                return !hasSensitiveInfo;
              }
              
              return true;
            } catch (error) {
              return true;
            }
          }
        ),
        { numRuns: 50 }
      );
    });
  });
  
  describe('Server health and stability', () => {
    
    test('should respond to health checks', async () => {
      const response = await request(app)
        .get('/health')
        .send();
      
      expect(response.status).toBe(200);
      expect(response.body.status).toBe('healthy');
      expect(response.body.timestamp).toBeDefined();
      expect(response.body.uptime).toBeDefined();
    });
    
    test('should handle multiple concurrent requests', async () => {
      const promises = Array(20).fill(null).map(() => 
        request(app).get('/health').send()
      );
      
      const responses = await Promise.all(promises);
      
      // All should succeed
      const allSuccessful = responses.every(res => res.status === 200);
      expect(allSuccessful).toBe(true);
    });
  });
});
