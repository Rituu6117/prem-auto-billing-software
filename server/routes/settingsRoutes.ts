import { Router } from "express";
import { SettingsController } from "../controllers/settingsController";
import { AuthMiddleware } from "../middleware/authMiddleware";

const router = Router();

// General settings are readable by anyone (useful for public header name / info)
router.get("/", SettingsController.get);

// Updating settings is permitted for logged-in operators
router.put("/", AuthMiddleware.verifyToken as any, SettingsController.update);

export default router;
