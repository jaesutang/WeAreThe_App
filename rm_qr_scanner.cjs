const fs = require('fs');
let content = fs.readFileSync('src/App.tsx', 'utf-8');

const lines = content.split('\n');
const start = lines.findIndex(l => l.startsWith('const QRScanner = ({'));

if (start !== -1) {
  let end = -1;
  let openBrackets = 0;
  for (let i = start; i < lines.length; i++) {
    if (lines[i].includes('{')) openBrackets += (lines[i].match(/\{/g) || []).length;
    if (lines[i].includes('}')) openBrackets -= (lines[i].match(/\}/g) || []).length;
    if (openBrackets === 0 && lines[i].includes('}')) {
      end = i;
      break;
    }
  }

  if (end !== -1) {
    content = [...lines.slice(0, start), ...lines.slice(end + 1)].join('\n');
    fs.writeFileSync('src/App.tsx', content);
    console.log('Removed QRScanner');
  } else {
    console.log('QRScanner end not found');
  }
} else {
  console.log('QRScanner not found');
}
