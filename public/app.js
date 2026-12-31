const find = selector => document.querySelector(selector);
const compare = find('#compare');

function validate({ name, email }) {
  // Python str.strip() dùng Unicode White_Space và bốn ký tự phân cách.
  const trimmed = name.replace(/^[\p{White_Space}\u001c-\u001f]+|[\p{White_Space}\u001c-\u001f]+$/gu, '');
  const length = Array.from(trimmed).length;
  if (length < 2 || length > 80) return 'Họ tên cần từ 2 đến 80 ký tự.';
  if (Array.from(email).length > 254 || /[\p{White_Space}\u001c-\u001f\ufeff]/u.test(email)
      || !/^[^.@]+(?:\.[^.@]+)*@[^.@]+(?:\.[^.@]+)+$/.test(email)) {
    return 'Email sai định dạng.';
  }
}

async function measure(data, local, counter) {
  const start = performance.now();
  let message = local && validate(data);
  let status = null;
  if (!message) {
    counter.posts++;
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
    const counter = { posts: 0 };
    const { message, status, time } = await measure(data, local, counter);
    output.textContent = message;
    if (status === 201) output.className = 'success';
    const row = document.createElement('li');
    const trace = counter.posts + ' POST' + (status ? ' · HTTP ' + status : '');
    row.textContent = [local ? 'Kết hợp' : 'Máy chủ', data.delay_ms + ' ms trễ', trace, time.toFixed(2) + ' ms', message].join(' · ');
    find('ol').append(row);
  } catch {
    output.textContent = 'Không nhận được phản hồi. Kiểm tra máy chủ rồi thử lại.';
  } finally {
    busy(false);
  }
});

function showTimes(row, times) {
  const mean = times.reduce((sum, time) => sum + time, 0) / times.length;
  const cell = row.insertCell();
  const range = document.createElement('small');
  range.textContent = Math.min(...times).toFixed(2) + ' – ' + Math.max(...times).toFixed(2);
  cell.append(mean.toFixed(2), document.createElement('br'), range);
  return mean;
}

compare.addEventListener('click', async () => {
  const table = find('tbody');
  const summary = find('#summary');
  table.replaceChildren();
  let serverTotal = 0;
  let localTotal = 0;
  busy(true);
  try {
    for (const option of find('#delay').options) {
      const delay = Number(option.value);
      summary.textContent = 'Đang đo ở mức ' + delay + ' ms…';
      const sample = { name: 'Demo Student', email: 'demo@', delay_ms: delay };
      const server = { posts: 0, times: [] };
      const local = { posts: 0, times: [] };
      for (let i = 0; i < 5; i++) {
        const remoteResult = await measure(sample, false, server);
        const localResult = await measure(sample, true, local);
        if (remoteResult.status !== 422 || localResult.status !== null ||
            remoteResult.message !== localResult.message) throw new Error('Sai kết quả');
        server.times.push(remoteResult.time);
        local.times.push(localResult.time);
      }
      const row = table.insertRow();
      row.insertCell().textContent = delay;
      const serverMean = showTimes(row, server.times);
      const localMean = showTimes(row, local.times);
      row.insertCell().textContent = (serverMean - localMean).toFixed(2);
      row.insertCell().textContent = server.posts + ' / ' + local.posts;
      serverTotal += server.posts;
      localTotal += local.posts;
    }
    summary.textContent = 'Tổng POST · Máy chủ: ' + serverTotal + ' · Kết hợp: ' + localTotal;
  } catch {
    summary.textContent = 'Chưa đo xong. Kiểm tra máy chủ và thử lại.';
  } finally {
    busy(false);
  }
});
