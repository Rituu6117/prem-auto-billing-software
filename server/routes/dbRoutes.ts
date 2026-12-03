import { Router } from "express";
import { DbController } from "../controllers/dbController";
import { AuthMiddleware } from "../middleware/authMiddleware";

const router = Router();

// DB status endpoint (authenticated users)
router.get("/status", DbController.getStatus);

// Backup, Restore & Sync is Super Admin only
router.use(AuthMiddleware.verifySuperAdmin as any);

router.get("/backup", DbController.exportBackup);
router.post("/restore", DbController.importRestore);
router.post("/sync", DbController.syncToMongo);

export default router;
