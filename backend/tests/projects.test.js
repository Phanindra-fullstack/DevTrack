const request = require('supertest');
const app = require('../app');

describe('Projects routes authentication checks', () => {
  test('GET /api/projects blocks unauthenticated request with 401', async () => {
    const res = await request(app).get('/api/projects');
    expect(res.statusCode).toBe(401);
    expect(res.body.success).toBe(false);
  });

  test('POST /api/projects blocks unauthenticated request with 401', async () => {
    const res = await request(app).post('/api/projects').send({});
    expect(res.statusCode).toBe(401);
    expect(res.body.success).toBe(false);
  });

  test('DELETE /api/projects/:id blocks unauthenticated request with 401', async () => {
    const res = await request(app).delete('/api/projects/507f1f77bcf86cd799439011');
    expect(res.statusCode).toBe(401);
    expect(res.body.success).toBe(false);
  });
});
