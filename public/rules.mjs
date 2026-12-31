export function validate(data) {
  if (typeof data?.name !== 'string' || data.name.trim().length < 2 || data.name.trim().length > 80) return 'Họ tên cần từ 2 đến 80 ký tự.';
  if (typeof data.email !== 'string' || data.email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)) return 'Email sai định dạng.';
  return '';
}
