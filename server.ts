import express from "express";
import path from "path";
import dotenv from "dotenv";
import { createServer as createViteServer } from "vite";
import { createApiApp } from "./server/app";
import { initFirestore } from "./server/database/dbClient";

// Load environment variables
dotenv.config();

async function bootstrap() {
  // Initialize Firebase Firestore Database Connection
  await initFirestore();

  const app = createApiApp();
  const PORT = Number(process.env.PORT) || 3000;

  // Integration with Vite
  if (process.env.NODE_ENV !== "production") {
    console.log("Starting development mode with Vite HMR...");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    console.log("Starting production mode...");
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`🚀 Prem Auto Service Center system running at http://localhost:${PORT}`);
  });
}

bootstrap().catch((err) => {
  console.error("Failure bootstrapping server:", err);
});
