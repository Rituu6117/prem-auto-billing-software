import { Router } from "express";
import { ServiceController } from "../controllers/serviceController";
import { AuthMiddleware } from "../middleware/authMiddleware";

const router = Router();

// Viewing is allowed for all authenticated users
router.get("/", AuthMiddleware.verifyToken as any, ServiceController.list);
router.get("/:id", AuthMiddleware.verifyToken as any, ServiceController.getById);

// Editing catalog items is Super Admin only
router.post("/", AuthMiddleware.verifySuperAdmin as any, ServiceController.create);
router.put("/:id", AuthMiddleware.verifySuperAdmin as any, ServiceController.update);
router.delete("/:id", AuthMiddleware.verifySuperAdmin as any, ServiceController.delete);

export default router;
