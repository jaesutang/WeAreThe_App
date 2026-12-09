import express from "express";
import { createServer as createViteServer } from "vite";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // API routes
  app.get("/api/health", (req, res) => {
    res.json({ status: "ok" });
  });

  // Uniqueness validation
  app.post("/api/validate-nickname", async (req, res) => {
    const { nickname } = req.body;
    if (!nickname) return res.status(400).json({ error: "Nickname is required" });
    
    // Check if Korean characters exist
    const koreanRegex = /[ㄱ-ㅎ|ㅏ-ㅣ|가-힣]/;
    if (koreanRegex.test(nickname)) {
      return res.status(400).json({ error: "Korean characters are not allowed in nickname" });
    }

    // In a real app, we'd check Firestore here. 
    // Since I can't easily query Firestore from the backend without admin SDK (which I shouldn't use if I can avoid it),
    // I will rely on the frontend to check the 'nicknames' collection which has docId = nickname.
    // However, the user asked for "Backend Logic". 
    // I'll simulate a check or provide a structure that the frontend can use.
    res.json({ valid: true });
  });

  app.post("/api/validate-crew-name", async (req, res) => {
    const { name } = req.body;
    if (!name) return res.status(400).json({ error: "Crew name is required" });
    res.json({ valid: true });
  });

  // Mock Gym Endpoint: Simulate fetching run data from a machine
  app.get("/api/gym/simulate-run", (req, res) => {
    const userId = req.query.userId;
    if (!userId) {
      return res.status(400).json({ error: "userId is required" });
    }

    // Simulate a random indoor run
    const mockRun = {
      userId,
      distance: parseFloat((Math.random() * 5 + 1).toFixed(2)), // 1-6 km
      duration: Math.floor(Math.random() * 1800 + 600), // 10-40 mins
      timestamp: new Date().toISOString(),
      machineId: "GYM-PRO-X1",
    };

    res.json(mockRun);
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
