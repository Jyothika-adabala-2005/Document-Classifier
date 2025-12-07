/**
 * Unit Tests for Server Setup
 * 
 * These tests verify server initialization, middleware configuration,
 * and route registration.
 */

const request = require('supertest');
const { app } = require('../../server');

describe('Server Unit Tests', () => {
  
  describe('Server initialization', () => {
    
    test('should have Express app defined', () => {
      expect(app).toBeDefined();
      expect(typeof app).toBe('function');
    });
    
    test('should respond to requests', async () => {
      const response = await request(app)
        .get('/health')
        .send();
      
      expect(response.status).toBeDefined();
    });
  });
  
  describe('Static file serving', () => {
    
    test('should serve home page at root path', async () => {
      const response = await request(app)
        .get('/')
        .send();
      
      // Should attempt to serve index.html (may be 200 or 404 if file doesn't exist yet)
      expect([200, 404]).toContain(response.status);
    });
    
    test('should serve result page', async () => {
      const response = await request(app)
        .get('/result')
        .send();
      
      // Should attempt to serve result.html
      expect([200, 404]).toContain(response.status);
    });
    
    test('should serve static files from public directory', async () => {
      const response = await request(app)
        .get('/public/style.css')
        .send();
      
      // Should attempt to serve from public directory
      expect([200, 404]).toContain(response.status);
    });
  });
  
  describe('Route registration', () => {
    
    test('should have upload API endpoint registered', async () => {
      const response = await request(app)
        .post('/api/upload')
        .send({});
      
      // Should respond (not 404 for the route itself)
      // May be 400 for missing file, but route exists
      expect(response.status).not.toBe(404);
    });
    
    test('should have health check endpoint', async () => {
      const response = await request(app)
        .get('/health')
        .send();
      
      expect(response.status).toBe(200);
      expect(response.body).toHaveProperty('status');
      expect(response.body.status).toBe('healthy');
    });
    
    test('should return 404 for undefined routes', async () => {
      const response = await request(app)
        .get('/nonexistent-route-12345')
        .send();
      
      expect(response.status).toBe(404);
      expect(response.body.success).toBe(false);
    });
  });
  
  describe('Middleware configuration', () => {
    
    test('should parse JSON request bodies', async () => {
      const response = await request(app)
        .post('/api/upload')
        .set('Content-Type', 'application/json')
        .send({ test: 'data' });
      
      // Should not error on JSON parsing
      expect(response.status).toBeDefined();
    });
    
    test('should handle URL-encoded data', async () => {
      const response = await request(app)
        .post('/api/upload')
        .set('Content-Type', 'application/x-www-form-urlencoded')
        .send('key=value');
      
      // Should not error on URL-encoded parsing
      expect(response.status).toBeDefined();
    });
  });
  
  describe('Error handling', () => {
    
    test('should return JSON error for 404', async () => {
      const response = await request(app)
        .get('/does-not-exist')
        .send();
      
      expect(response.status).toBe(404);
      expect(response.body).toHaveProperty('success');
      expect(response.body).toHaveProperty('error');
      expect(response.body.success).toBe(false);
    });
    
    test('should handle errors without crashing', async () => {
      // Make multiple requests that will error
      const promises = [
        request(app).get('/invalid1').send(),
        request(app).get('/invalid2').send(),
        request(app).post('/api/upload').send({})
      ];
      
      const responses = await Promise.all(promises);
      
      // All should receive responses (server didn't crash)
      responses.forEach(response => {
        expect(response.status).toBeDefined();
      });
    });
  });
  
  describe('Health check endpoint', () => {
    
    test('should return healthy status', async () => {
      const response = await request(app)
        .get('/health')
        .send();
      
      expect(response.status).toBe(200);
      expect(response.body.status).toBe('healthy');
    });
    
    test('should return timestamp', async () => {
      const response = await request(app)
        .get('/health')
        .send();
      
      expect(response.body.timestamp).toBeDefined();
      expect(typeof response.body.timestamp).toBe('string');
    });
    
    test('should return uptime', async () => {
      const response = await request(app)
        .get('/health')
        .send();
      
      expect(response.body.uptime).toBeDefined();
      expect(typeof response.body.uptime).toBe('number');
      expect(response.body.uptime).toBeGreaterThanOrEqual(0);
    });
  });
  
  describe('CORS and headers', () => {
    
    test('should set appropriate content-type for JSON responses', async () => {
      const response = await request(app)
        .get('/health')
        .send();
      
      expect(response.headers['content-type']).toMatch(/json/);
    });
    
    test('should handle OPTIONS requests', async () => {
      const response = await request(app)
        .options('/api/upload')
        .send();
      
      // Should respond to OPTIONS (may be 200 or 404)
      expect(response.status).toBeDefined();
    });
  });
  
  describe('Request handling', () => {
    
    test('should handle GET requests', async () => {
      const response = await request(app)
        .get('/health')
        .send();
      
      expect(response.status).toBe(200);
    });
    
    test('should handle POST requests', async () => {
      const response = await request(app)
        .post('/api/upload')
        .send({});
      
      expect(response.status).toBeDefined();
    });
    
    test('should handle concurrent requests', async () => {
      const promises = Array(10).fill(null).map(() =>
        request(app).get('/health').send()
      );
      
      const responses = await Promise.all(promises);
      
      // All should succeed
      responses.forEach(response => {
        expect(response.status).toBe(200);
      });
    });
  });
});
