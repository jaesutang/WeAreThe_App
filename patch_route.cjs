const fs = require('fs');

let content = fs.readFileSync('src/App.tsx', 'utf-8');

const target = `<Route path="/run/solo" element={<ActiveSoloRunScreen />} />`;
const replacement = `<Route path="/run/solo" element={<ActiveSoloRunScreen />} />
        <Route path="/run/indoor" element={<IndoorRunScreen />} />`;

content = content.replace(target, replacement);

fs.writeFileSync('src/App.tsx', content);
console.log('Patched routes');
