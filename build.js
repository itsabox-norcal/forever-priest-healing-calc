// Builds dist/index.html, the one page with both tabs: inlines src/model.js into src/template.html at /*MODEL*/,
// and the gear planner (planner/template.html with planner/data.json at /*DATA*/) at <!--GEAR-->.
const fs = require('fs'), path = require('path'), rd = f => fs.readFileSync(path.join(__dirname, f), 'utf8');
const model = rd('src/model.js').replace(/if \(typeof module[^\n]*\n/, '');
const gear = rd('planner/template.html').replace('/*DATA*/', () => rd('planner/data.json').trim());
const page = rd('src/template.html').replace('/*MODEL*/', () => model).replace('<!--GEAR-->', () => gear);
fs.mkdirSync(path.join(__dirname, 'dist'), { recursive: true });
fs.writeFileSync(path.join(__dirname, 'dist/index.html'), page);
console.log('built dist/index.html', page.length, 'bytes');
