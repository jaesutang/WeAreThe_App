const fs = require('fs');
let content = fs.readFileSync('src/App.tsx', 'utf-8');

const target = `      const config = { ...defaultCustomization, ...userData.character_config };
      delete config.shape;
      delete config.avatarShape;
      setCustomization(config as Record<string, string>);`;

const replacement = `      const config = { ...defaultCustomization, ...userData.character_config } as Record<string, any>;
      delete config.shape;
      delete config.avatarShape;
      setCustomization(config as Record<string, string>);`;

content = content.replace(target, replacement);
fs.writeFileSync('src/App.tsx', content);
console.log('Patched Typescript errors');
