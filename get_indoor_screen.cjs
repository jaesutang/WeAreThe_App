const fs = require('fs');
const content = fs.readFileSync('src/App.tsx', 'utf-8');
const lines = content.split('\n');
const start = lines.findIndex(l => l.includes('const IndoorRunScreen = () => {'));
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
console.log(`Start: ${start}, End: ${end}`);
fs.writeFileSync('indoor_screen.txt', lines.slice(start, end + 1).join('\n'));
