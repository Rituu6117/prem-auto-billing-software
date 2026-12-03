import { Router } from "express";
import { ReportController } from "../controllers/reportController";
import { AuthMiddleware } from "../middleware/authMiddleware";

const router = Router();

// Viewing analytics requires authentication
router.get("/dashboard-stats", AuthMiddleware.verifyToken as any, ReportController.getDashboardStats);

export default router;
