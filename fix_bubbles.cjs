const fs = require('fs');
let content = fs.readFileSync('src/App.tsx', 'utf8');

// Replace orange bubbles
const regexOrange = /<div class="relative bg-\[#ff6600\] px-3 py-1\.5 rounded-2xl flex items-center justify-center min-w-\[60px\] h-\[32px\] bubble-orange">([\s\S]*?)<\/div>/g;
content = content.replace(regexOrange, (match, inner) => {
    let newInner = inner.replace(/class="absolute /g, 'class="col-start-1 row-start-1 ');
    return `<div class="relative bg-[#ff6600] px-3 py-1.5 rounded-2xl grid place-items-center min-w-[60px] h-[32px] bubble-orange">${newInner}</div>`;
});

// Replace white bubbles
const regexWhite = /<div class="relative bg-white px-3 py-1\.5 rounded-2xl flex items-center justify-center min-w-\[60px\] h-\[32px\] bubble-white text-neutral-900">([\s\S]*?)<\/div>/g;
content = content.replace(regexWhite, (match, inner) => {
    let newInner = inner.replace(/class="absolute /g, 'class="col-start-1 row-start-1 ');
    return `<div class="relative bg-white px-3 py-1.5 rounded-2xl grid place-items-center min-w-[60px] h-[32px] bubble-white text-neutral-900">${newInner}</div>`;
});

fs.writeFileSync('src/App.tsx', content);
console.log("Bubbles fixed!");
