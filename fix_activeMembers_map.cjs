const fs = require('fs');
let content = fs.readFileSync('src/App.tsx', 'utf8');

const brokenMap1 = `{activeMembers.filter(m => m.uid !== user?.uid).map(member => (`;
const fixedMap1 = `{activeMembers.filter(m => m.uid !== user?.uid && (m.activeRunStatus === 'solo' || m.activeRunStatus === 'crew')).map(member => (`;

while(content.includes(brokenMap1)) {
    content = content.replace(brokenMap1, fixedMap1);
    console.log("Fixed one activeMembers.map!");
}

fs.writeFileSync('src/App.tsx', content);
