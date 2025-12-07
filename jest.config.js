/**
 * Jest Configuration
 * Configures the test environment for unit and property-based tests
 */

module.exports = {
  // Test environment
  testEnvironment: 'node',

  // Test file patterns
  testMatch: [
    '**/tests/**/*.test.js',
    '**/tests/**/*.property.test.js'
  ],

  // Coverage configuration
  collectCoverageFrom: [
    'helpers/**/*.js',
    'routes/**/*.js',
    'server.js',
    '!**/node_modules/**',
    '!**/tests/**'
  ],

  // Coverage thresholds
  coverageThreshold: {
    global: {
      branches: 70,
      functions: 70,
      lines: 70,
      statements: 70
    }
  },

  // Verbose output
  verbose: true,

  // Test timeout (increased for property-based tests)
  testTimeout: 10000
};
