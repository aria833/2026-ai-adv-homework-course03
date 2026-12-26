const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const root = path.join(__dirname, '..');
execFileSync(process.execPath, ['generate-openapi.js'], { cwd: root, stdio: 'inherit' });
const spec = JSON.parse(fs.readFileSync(path.join(root, 'openapi.json'), 'utf8'));

function sample(schema) {
  if (!schema) return null;
  if (schema.example !== undefined) return schema.example;
  if (schema.enum) return schema.enum[0];
  if (schema.type === 'object') return Object.fromEntries(Object.entries(schema.properties || {}).map(([key, value]) => [key, sample(value)]));
  if (schema.type === 'array') return [sample(schema.items)];
  if (schema.type === 'integer' || schema.type === 'number') return 1;
  if (schema.type === 'boolean') return false;
  return schema.format === 'email' ? 'user@example.com' : '';
}

const groups = new Map();
for (const [route, operations] of Object.entries(spec.paths)) {
  for (const [method, operation] of Object.entries(operations)) {
    if (!['get', 'post', 'put', 'patch', 'delete'].includes(method)) continue;
    const tag = operation.tags?.[0] || 'Other';
    if (!groups.has(tag)) groups.set(tag, []);
    const pathname = route.replace(/\{([^}]+)\}/g, '{{$1}}');
    const query = (operation.parameters || []).filter(parameter => parameter.in === 'query').map(parameter => ({ key: parameter.name, value: String(sample(parameter.schema) ?? ''), disabled: !parameter.required }));
    const headers = [];
    if (operation.security?.some(entry => entry.sessionId)) headers.push({ key: 'X-Session-Id', value: '{{sessionId}}', disabled: true, description: '訪客購物車需啟用此標頭，並停用 Bearer 認證' });
    const request = {
      method: method.toUpperCase(),
      url: { raw: `{{baseUrl}}${pathname}`, host: ['{{baseUrl}}'], path: pathname.slice(1).split('/'), ...(query.length ? { query } : {}) },
      header: headers,
      auth: operation.security?.some(entry => entry.bearerAuth) ? { type: 'bearer', bearer: [{ key: 'token', value: '{{token}}', type: 'string' }] } : { type: 'noauth' },
      description: operation.description || operation.summary || ''
    };
    const jsonBody = operation.requestBody?.content?.['application/json'];
    if (jsonBody) {
      request.header.push({ key: 'Content-Type', value: 'application/json' });
      request.body = { mode: 'raw', raw: JSON.stringify(sample(jsonBody.schema), null, 2), options: { raw: { language: 'json' } } };
    }
    const entry = { name: operation.summary || `${method.toUpperCase()} ${route}`, request, response: [] };
    if (route === '/api/auth/login' && method === 'post') {
      request.body.raw = JSON.stringify({ email: 'admin@hexschool.com', password: '12345678' }, null, 2);
      entry.event = [{ listen: 'test', script: { type: 'text/javascript', exec: [
        'if (pm.response.code === 200) {',
        '  const body = pm.response.json();',
        '  if (body.data && body.data.token) pm.collectionVariables.set("token", body.data.token);',
        '}'
      ] } }];
    }
    groups.get(tag).push(entry);
  }
}

const collection = {
  info: { name: '花卉電商 API', schema: 'https://schema.getpostman.com/json/collection/v2.1.0/collection.json', description: '由 openapi.json 產生；登入後自動保存 JWT。' },
  item: [...groups].map(([name, item]) => ({ name, item })),
  variable: [
    { key: 'baseUrl', value: 'http://localhost:3001' },
    { key: 'token', value: '' },
    { key: 'sessionId', value: '' }
  ]
};
const output = path.join(root, 'postman_collection.json');
fs.writeFileSync(output, JSON.stringify(collection, null, 2) + '\n');
JSON.parse(fs.readFileSync(output, 'utf8'));
console.log(`Generated ${output}`);
