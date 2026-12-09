const fs = require('fs');

let content = fs.readFileSync('src/App.tsx', 'utf-8');

const target = `interface UserData {
  uid: string;`;

const replacement = `interface UserData {
  uid: string;
  characterCustomization?: Record<string, string>;`;

content = content.replace(target, replacement);

fs.writeFileSync('src/App.tsx', content);
console.log('Patched UserData');
