const request = require('supertest');
const app = require('../app');

describe('Comments, Activities & Dashboard authentication checks', () => {
  test('POST /api/comments blocks unauthenticated request with 401', async () => {
    const res = await request(app).post('/api/comments').send({
      task: '507f1f77bcf86cd799439011',
      content: 'Looks good',
    });
    expect(res.statusCode).toBe(401);
  });

  test('GET /api/comments/:taskId blocks unauthenticated request with 401', async () => {
    const res = await request(app).get('/api/comments/507f1f77bcf86cd799439011');
    expect(res.statusCode).toBe(401);
  });

  test('GET /api/activities blocks unauthenticated request with 401', async () => {
    const res = await request(app).get('/api/activities');
    expect(res.statusCode).toBe(401);
  });

  test('GET /api/dashboard/summary blocks unauthenticated request with 401', async () => {
    const res = await request(app).get('/api/dashboard/summary');
    expect(res.statusCode).toBe(401);
  });
});
