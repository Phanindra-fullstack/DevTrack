const request = require('supertest');
const app = require('../app');

describe('Tasks routes authentication checks', () => {
  test('GET /api/tasks blocks unauthenticated request with 401', async () => {
    const res = await request(app).get('/api/tasks');
    expect(res.statusCode).toBe(401);
    expect(res.body.success).toBe(false);
  });

  test('POST /api/tasks blocks unauthenticated request with 401', async () => {
    const res = await request(app).post('/api/tasks').send({});
    expect(res.statusCode).toBe(401);
    expect(res.body.success).toBe(false);
  });

  test('PATCH /api/tasks/:id blocks unauthenticated request with 401', async () => {
    const res = await request(app).patch('/api/tasks/507f1f77bcf86cd799439011').send({
      status: 'In Progress',
    });
    expect(res.statusCode).toBe(401);
    expect(res.body.success).toBe(false);
  });
});
