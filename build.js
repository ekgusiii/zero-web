// 웹 파일을 앱에 담을 www/ 로 복사한다
const fs = require('fs');
fs.rmSync('www', { recursive: true, force: true });
fs.mkdirSync('www');
for (const f of ['index.html', 'native.js', 'manifest.webmanifest', 'fonts', 'icons']) fs.cpSync(f, `www/${f}`, { recursive: true });
