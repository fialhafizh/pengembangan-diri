// Server Telegram palsu untuk uji lokal: mencatat semua panggilan API bot ke berkas JSONL.
import http from 'node:http';
import { appendFileSync, writeFileSync } from 'node:fs';
const berkas = process.argv[2];
writeFileSync(berkas, '');
let id = 100;
let foto = 0;
http.createServer((req, res) => {
  let body = [];
  req.on('data', (c) => body.push(c));
  req.on('end', () => {
    const metode = req.url.split('/').pop();
    const buf = Buffer.concat(body);
    let isi;
    if ((req.headers['content-type'] ?? '').includes('json')) isi = JSON.parse(buf.toString() || '{}');
    else {
      const a = buf.indexOf(Buffer.from([137, 80, 78, 71]));
      const b = buf.indexOf(Buffer.from('IEND'));
      if (a >= 0 && b > a) writeFileSync(berkas.replace('.jsonl', `-foto-${++foto}.png`), buf.subarray(a, b + 8));
      isi = { multipart: true, bytes: buf.length, png: a >= 0 };
    }
    appendFileSync(berkas, JSON.stringify({ metode, isi, auth: (req.headers.authorization ?? '').split(' ')[0], ttl: req.headers.ttl }) + '\n');
    res.setHeader('content-type', 'application/json');
    res.end(JSON.stringify({ ok: true, result: { message_id: ++id } }));
  });
}).listen(8790, () => console.log('tg palsu siap :8790'));
