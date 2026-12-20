'use strict';
// Build one offline file. Include public references and simulation results only.
const fs = require('node:fs');
const path = require('node:path');
const read = file => fs.readFileSync(path.join(__dirname, file), 'utf8');
const emptyLibrary = '<script type="application/json" id="library-data">null</script>';
const results = JSON.stringify(JSON.parse(read('src/results/personal.json'))).replaceAll('<','\\u003c');
const html = read('index.html')
  .replace(/<link rel="stylesheet" href="(src\/styles\/[a-z-]+\.css)">/g,
    (_,file) => '<style>\n' + read(file) + '</style>')
  .replace(/<script src="(src\/[a-z-]+\.js)"><\/script>/g,
    (_,file) => '<script>\n' + read(file).replace(/<\/script/gi,'<\\/script') + '</script>')
  .replace('id="personal-data">null</script>', () => 'id="personal-data">' + results + '</script>');
if (!html.includes(emptyLibrary) || !html.includes('id="vector-data">null</script>') ||
    /id="preview-|data:image\/(?:webp|png|jpeg);base64,[\w+/]{20}/.test(html) || html.includes('<script src=') || html.includes('<link rel="stylesheet"')) {
  throw new Error('Expected a standalone page with an empty reference library');
}
process.stdout.write(html);
