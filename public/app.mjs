import {validate} from './rules.mjs';
const form = document.querySelector('form');
form.addEventListener('submit',async event => {
  event.preventDefault();
  const data = {name:form.querySelector('#name').value,email:form.querySelector('#email').value};
  const local = form.querySelector('#mode').value === 'local';
  const start = performance.now();
  let message = local ? validate(data) : '';
  let trace = '0 POST';
  const button = form.querySelector('button');
  button.disabled = true;
  try {
    if (!message) {
      trace = '1 POST';
      const response = await fetch('/api/register',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)});
      trace += ' · HTTP '+response.status;
      message = (await response.json()).message;
    }
  } catch { message = 'Không nhận được phản hồi máy chủ.'; }
  finally { button.disabled = false; }
  const ms = (performance.now()-start).toFixed(1);
  form.querySelector('output').textContent = message;
  const row = document.createElement('li');
  row.textContent = [local ? 'Trình duyệt + máy chủ' : 'Máy chủ',trace,ms+' ms',message].join(' · ');
  document.querySelector('ol').append(row);
});
