import { Router } from "express";
import { AuthController } from "../controllers/authController";
import { AuthMiddleware } from "../middleware/authMiddleware";

const router = Router();

router.post("/register", AuthController.register);
router.post("/login", AuthController.login);
router.get("/me", AuthMiddleware.verifyToken as any, AuthController.getCurrentUser);
router.put("/profile", AuthMiddleware.verifyToken as any, AuthController.updateProfile);

export default router;
