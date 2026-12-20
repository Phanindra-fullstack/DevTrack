const request = require('supertest');
const app = require('../app');

describe('Bugs routes authentication checks', () => {
  test('GET /api/bugs blocks unauthenticated request with 401', async () => {
    const res = await request(app).get('/api/bugs');
    expect(res.statusCode).toBe(401);
    expect(res.body.success).toBe(false);
  });

  test('POST /api/bugs blocks unauthenticated request with 401', async () => {
    const res = await request(app).post('/api/bugs').send({});
    expect(res.statusCode).toBe(401);
    expect(res.body.success).toBe(false);
  });

  test('PATCH /api/bugs/:id blocks unauthenticated request with 401', async () => {
    const res = await request(app).patch('/api/bugs/507f1f77bcf86cd799439011').send({
      status: 'Resolved',
    });
    expect(res.statusCode).toBe(401);
    expect(res.body.success).toBe(false);
  });
});
