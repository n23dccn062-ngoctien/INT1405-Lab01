const find = selector => document.querySelector(selector);
const compare = find('#compare');

function validate({ name, email }) {
  const length = Array.from(name.trim()).length;
  if (length < 2 || length > 80) return 'Họ tên cần từ 2 đến 80 ký tự.';
  if (Array.from(email).length > 254 || !/^[^\s@]+@[^\s@.]+(?:\.[^\s@.]+)+$/.test(email)) {
    return 'Email sai định dạng.';
  }
}

async function measure(data, local) {
  const start = performance.now();
  let message = local && validate(data);
  let status = null;
  if (!message) {
    const response = await fetch('/api/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
      signal: AbortSignal.timeout(8000)
    });
    status = response.status;
    message = (await response.json()).message;
  }
  return { message, status, time: performance.now() - start };
}

function busy(value) {
  find('fieldset').disabled = value;
  compare.disabled = value;
}

find('form').addEventListener('submit', async event => {
  event.preventDefault();
  const data = { name: find('#name').value, email: find('#email').value, delay_ms: Number(find('#delay').value) };
  const local = find('#mode').value === 'local';
  const output = find('output');
  busy(true);
  output.className = '';
  output.textContent = 'Đang kiểm tra…';
  try {
    const { message, status, time } = await measure(data, local);
    output.textContent = message;
    if (status === 201) output.className = 'success';
    const row = document.createElement('li');
    const trace = status ? '1 POST · HTTP ' + status : '0 POST';
    row.textContent = [local ? 'Kết hợp' : 'Máy chủ', data.delay_ms + ' ms trễ', trace, time.toFixed(2) + ' ms', message].join(' · ');
    find('ol').append(row);
  } catch {
    output.textContent = 'Không nhận được phản hồi. Kiểm tra máy chủ rồi thử lại.';
  } finally {
    busy(false);
  }
});

compare.addEventListener('click', async () => {
  const table = find('tbody');
  const summary = find('#summary');
  table.replaceChildren();
  busy(true);
  try {
    for (const option of find('#delay').options) {
      const delay = Number(option.value);
      summary.textContent = 'Đang đo ở mức ' + delay + ' ms…';
      const sample = { name: 'Demo Student', email: 'demo@', delay_ms: delay };
      const server = await measure(sample, false);
      const local = await measure(sample, true);
      if (server.status !== 422 || local.status !== null) throw new Error('Sai kết quả');
      const row = table.insertRow();
      for (const value of [delay, server.time.toFixed(2), local.time.toFixed(2), (server.time - local.time).toFixed(2)]) {
        row.insertCell().textContent = value;
      }
    }
    summary.textContent = 'Đơn vị ms · Máy chủ gửi 5 POST, chế độ kết hợp gửi 0 POST.';
  } catch {
    summary.textContent = 'Chưa đo xong. Kiểm tra máy chủ và thử lại.';
  } finally {
    busy(false);
  }
});
