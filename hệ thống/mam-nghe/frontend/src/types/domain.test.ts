import { describe, expect, it } from 'vitest';
import { givenName, initials, STATUS_FLOW, STATUS_LABEL } from './domain';

describe('tiện ích hiển thị', () => {
  it('lấy tên gọi và chữ viết tắt theo cách gọi tiếng Việt', () => {
    expect(givenName('Nguyễn Ngọc Hân')).toBe('Ngọc Hân');
    expect(initials('Nguyễn Ngọc Hân')).toBe('NH');
    expect(givenName('Hân')).toBe('Hân');
  });
  it('luồng trạng thái hồ sơ theo thiết kế có nhãn tiếng Việt', () => {
    expect(STATUS_FLOW.map(s => STATUS_LABEL[s])).toEqual(['Đã lưu cơ hội', 'Đã chuẩn bị CV', 'Đã nộp hồ sơ', 'Chờ phản hồi', 'Đã phỏng vấn']);
  });
});
