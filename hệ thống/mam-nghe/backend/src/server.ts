import { app } from './app.js';
import { env } from './config/env.js';
import { runWeeklyDigest } from './services/digest.js';

app.listen(env.port, () => console.log(`Mầm Nghề API chạy tại http://localhost:${env.port}/api/v1/health`));

// Bản tin "nghề & cơ hội mới" hằng tuần cho người đã bật email (kiểm tra mỗi 6 giờ).
const tick = () => runWeeklyDigest().then(n => n && console.log(`Đã đưa ${n} email vào hàng đợi.`)).catch(e => console.error('Lỗi gửi bản tin:', e));
setTimeout(tick, 60_000);
setInterval(tick, 6 * 60 * 60 * 1000);
