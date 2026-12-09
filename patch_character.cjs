const fs = require('fs');
let content = fs.readFileSync('src/App.tsx', 'utf8');

const oldComponentStart = `const CharacterScreen = () => {`;
const oldComponentEndRegex = /return \(\s*<div className="min-h-screen bg-neutral-900 flex flex-col p-8 pb-32">([\s\S]*?)<\/div>\s*\);\s*};/g;

// Instead of regex replacing the whole thing, let's extract it properly.
