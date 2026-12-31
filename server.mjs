import http from 'node:http';
import {readFile} from 'node:fs/promises';
import {validate} from './public/rules.mjs';
const emails = new Set();
const files = new Map([['/', 'index.html'], ['/rules.mjs','rules.mjs'], ['/app.mjs','app.mjs']]);
http.createServer(async (req,res) => {
  function reply(status,message) {
    res.writeHead(status, {'Content-Type':'application/json; charset=utf-8'});
    res.end(JSON.stringify({message}));
  }
  try {
    if (req.method === 'GET' && files.has(req.url)) {
      const file = files.get(req.url);
      const body = await readFile(new URL('./public/'+file,import.meta.url));
      res.writeHead(200, {'Content-Type':file.endsWith('.html') ? 'text/html; charset=utf-8' : 'text/javascript; charset=utf-8'});
      return res.end(body);
    }
    if (req.url !== '/api/register') return reply(404,'Sai đường dẫn.');
    if (req.method !== 'POST') return reply(405,'Yêu cầu POST.');
    await new Promise(resolve => setTimeout(resolve,600));
    if (req.headers['content-type']?.split(';')[0] !== 'application/json') return reply(415,'Yêu cầu application/json.');
    const chunks = [];
    let size = 0;
    for await (const chunk of req) {
      size += chunk.length;
      if (size > 8192) return reply(413,'Dữ liệu quá lớn.');
      chunks.push(chunk);
    }
    let data;
    try { data = JSON.parse(Buffer.concat(chunks).toString()); }
    catch { return reply(400,'JSON sai cú pháp.'); }
    const error = validate(data);
    if (error) return reply(422,error);
    const key = data.email.toLowerCase();
    if (emails.has(key)) return reply(409,'Email đã đăng ký.');
    emails.add(key);
    reply(201,'Đăng ký thành công.');
  } catch { if (!res.headersSent) reply(500,'Lỗi xử lý yêu cầu.'); }
}).listen(Number(process.env.PORT || 3000),'127.0.0.1',function () { console.log('http://127.0.0.1:'+this.address().port); });
