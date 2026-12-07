// Builds dist/index.html: inlines src/model.js into src/template.html at the /*MODEL*/ marker.
const fs = require('fs'), path = require('path');
const model = fs.readFileSync(path.join(__dirname, 'src/model.js'), 'utf8').replace(/if \(typeof module[^\n]*\n/, '');
const page = fs.readFileSync(path.join(__dirname, 'src/template.html'), 'utf8').replace('/*MODEL*/', () => model);
fs.mkdirSync(path.join(__dirname, 'dist'), { recursive: true });
fs.writeFileSync(path.join(__dirname, 'dist/index.html'), page);
console.log('built dist/index.html', page.length, 'bytes');
