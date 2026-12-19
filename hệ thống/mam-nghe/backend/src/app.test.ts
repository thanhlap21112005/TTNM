import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { app } from './app.js';

describe('API nền tảng', () => {
  it('trả health mà không cần kết nối cơ sở dữ liệu', async () => {
    const response = await request(app).get('/api/v1/health');
    expect(response.status).toBe(200);
    expect(response.body.status).toBe('ok');
  });
  it('từ chối dữ liệu đăng ký không hợp lệ bằng lỗi 400', async () => {
    const response = await request(app).post('/api/v1/auth/register').send({ phone: 'sai', password: '123' });
    expect(response.status).toBe(400);
  });
});
