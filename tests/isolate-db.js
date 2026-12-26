const fs = require('fs');
const os = require('os');
const path = require('path');

const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'flower-test-'));
process.env.DATABASE_PATH = path.join(directory, 'database.sqlite');
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET ||= 'test-only-jwt-secret';

afterAll(() => {
  try { require('../src/database').close(); } catch (_) { /* Database was not opened. */ }
  fs.rmSync(directory, { recursive: true, force: true });
});
