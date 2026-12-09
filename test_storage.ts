import { initializeApp } from 'firebase/app';
import { getStorage } from 'firebase/storage';
import fs from 'fs';

const config = JSON.parse(fs.readFileSync('./firebase-applet-config.json', 'utf8'));
const app = initializeApp(config);
try {
  const storage = getStorage(app);
  console.log("Storage initialized successfully");
} catch (e: any) {
  console.error("Error:", e.message);
}
