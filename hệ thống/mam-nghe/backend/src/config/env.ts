import 'dotenv/config';
import path from 'node:path';
export const env = {
  port: Number(process.env.PORT ?? 4000),
  jwtSecret: process.env.JWT_SECRET ?? 'chi-dung-cho-moi-truong-phat-trien-thay-the-khi-trien-khai',
  /** Danh sách origin web được gọi API, phân tách bằng dấu phẩy. */
  clientOrigins: (process.env.CLIENT_ORIGIN ?? 'http://localhost:5173').split(',').map(o => o.trim()).filter(Boolean),
  /** Origin chính (dùng cho liên kết trong email). */
  get clientOrigin() { return this.clientOrigins[0]; },
  production: process.env.NODE_ENV === 'production',
  /** Thư mục ghi email chờ gửi (.eml) khi chưa cấu hình máy chủ SMTP. */
  outboxDir: process.env.MAIL_OUTBOX_DIR ?? path.resolve('outbox'),
  mailFrom: process.env.MAIL_FROM ?? 'thongbao@mamnghe.local',
  /** Chưa tích hợp nhà mạng SMS: ngoài môi trường production, mã OTP được trả về để thử nghiệm. */
  smsDevMode: process.env.SMS_DEV_MODE ? process.env.SMS_DEV_MODE === '1' : process.env.NODE_ENV !== 'production',
};
