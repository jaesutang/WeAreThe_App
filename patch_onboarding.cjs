const fs = require('fs');
let content = fs.readFileSync('src/App.tsx', 'utf-8');

const target = `        total_outdoor_dist: 0,
        character_config: { shape: 'Box' },
        followers: [],`;

const replacement = `        total_outdoor_dist: 0,
        character_config: {
          gender: 'male',
          hair: 'short',
          top: 'tshirt',
          bottom: 'shorts',
          socks: 'ankle',
          shoes: 'sneakers'
        },
        followers: [],`;

content = content.replace(target, replacement);
fs.writeFileSync('src/App.tsx', content);
console.log('Patched onboarding');
