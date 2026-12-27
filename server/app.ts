import express from "express";
import authRoutes from "./routes/authRoutes";
import customerRoutes from "./routes/customerRoutes";
import inventoryRoutes from "./routes/inventoryRoutes";
import serviceRoutes from "./routes/serviceRoutes";
import invoiceRoutes from "./routes/invoiceRoutes";
import bookingRoutes from "./routes/bookingRoutes";
import reportRoutes from "./routes/reportRoutes";
import userRoutes from "./routes/userRoutes";
import dbRoutes from "./routes/dbRoutes";
import settingsRoutes from "./routes/settingsRoutes";
import { initFirestore } from "./database/dbClient";

export function createApiApp() {
  const app = express();

  // CORS middleware for external client integrations (e.g. separate Customer Booking Website)
  app.use((req, res, next) => {
    const allowedOrigin = process.env.CORS_ORIGIN || "*";
    res.header("Access-Control-Allow-Origin", allowedOrigin);
    res.header("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS, PATCH");
    res.header(
      "Access-Control-Allow-Headers",
      "Origin, X-Requested-With, Content-Type, Accept, Authorization"
    );
    if (req.method === "OPTIONS") {
      return res.sendStatus(200);
    }
    next();
  });

  // Prevent browser/CDN caching of live API responses (e.g. Booking Queue & Dashboard stats)
  app.use("/api", (_req, res, next) => {
    res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate, proxy-revalidate");
    res.setHeader("Pragma", "no-cache");
    res.setHeader("Expires", "0");
    next();
  });

  // Body parsers
  app.use(express.json({ limit: "50mb" }));
  app.use(express.urlencoded({ extended: true, limit: "50mb" }));

  // Lightweight health check endpoint (safe on cold start even if Firestore is unconfigured)
  app.get("/api/health", async (_req, res) => {
    try {
      await initFirestore();
      return res.status(200).json({
        status: "ok",
        database: "firestore",
        connected: true,
        timestamp: new Date().toISOString(),
      });
    } catch (err: any) {
      return res.status(503).json({
        status: "error",
        database: "firestore",
        connected: false,
        message: err?.message || "Firestore initialization failed.",
        timestamp: new Date().toISOString(),
      });
    }
  });

  // Ensure Firestore is initialized before handling API routes (important for serverless cold starts)
  app.use("/api", async (_req, _res, next) => {
    try {
      await initFirestore();
      next();
    } catch (err) {
      next(err);
    }
  });

  // API Route Mountpoints
  app.use("/api/auth", authRoutes);
  app.use("/api/customers", customerRoutes);
  app.use("/api/inventory", inventoryRoutes);
  app.use("/api/services", serviceRoutes);
  app.use("/api/invoices", invoiceRoutes);
  app.use("/api/bookings", bookingRoutes);
  app.use("/api/reports", reportRoutes);
  app.use("/api/users", userRoutes);
  app.use("/api/db", dbRoutes);
  app.use("/api/settings", settingsRoutes);

  // Global Error Handler
  app.use(
    (
      err: any,
      _req: express.Request,
      res: express.Response,
      _next: express.NextFunction
    ) => {
      console.error("Unhandled server error:", err);
      res.status(500).json({
        message: err?.message || "An unexpected server error occurred.",
      });
    }
  );

  return app;
}
