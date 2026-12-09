const fs = require('fs');
let content = fs.readFileSync('src/App.tsx', 'utf-8');

const target = `  characterCustomization?: Record<string, string>;
  nickname: string;
  gender: string;
  crewIds: string[];
  total_indoor_dist: number;
  total_outdoor_dist: number;
  total_duration?: number;
  avatarShape?: 'sphere' | 'cube';
  character_config: {
    shape: 'Box' | 'Sphere';
  };`;

const replacement = `  nickname: string;
  gender: string;
  crewIds: string[];
  total_indoor_dist: number;
  total_outdoor_dist: number;
  total_duration?: number;
  character_config?: {
    gender: 'male' | 'female' | 'other';
    hair: 'short' | 'long' | 'ponytail';
    top: 'tshirt' | 'hoodie' | 'shirt';
    bottom: 'shorts' | 'jeans' | 'training';
    socks: 'ankle' | 'long' | 'striped';
    shoes: 'sneakers' | 'dress' | 'sandals';
  };`;

content = content.replace(target, replacement);
fs.writeFileSync('src/App.tsx', content);
console.log('Patched types');
