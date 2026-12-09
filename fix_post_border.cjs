const fs = require('fs');
let content = fs.readFileSync('src/App.tsx', 'utf8');

// Also update the comment section of PostCard just in case
const cmt1 = `className="bg-neutral-50 rounded-2xl p-4 relative"`;
const cmt2 = `className="bg-white/5 rounded-2xl p-4 relative border border-white/5"`;
content = content.replace(cmt1, cmt2);

const cmt3 = `className="font-bold text-neutral-900 text-sm mb-1"`;
const cmt4 = `className="font-bold text-white text-sm mb-1"`;
content = content.replace(cmt3, cmt4);

const cmt5 = `className="text-neutral-700 text-sm"`;
const cmt6 = `className="text-white/80 text-sm"`;
content = content.replace(cmt5, cmt6);

const cmt7 = `className="flex-1 bg-neutral-100 rounded-full px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"`;
const cmt8 = `className="flex-1 bg-white/5 border border-white/10 rounded-full px-4 py-2 text-sm text-white focus:outline-none focus:ring-2 focus:ring-blue-500 placeholder-white/30"`;
content = content.replace(cmt7, cmt8);

fs.writeFileSync('src/App.tsx', content);
console.log("Comments patched");
