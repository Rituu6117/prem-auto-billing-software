import { Router } from "express";
import { UserController } from "../controllers/userController";
import { AuthMiddleware } from "../middleware/authMiddleware";

const router = Router();

// Only Super Admin can manage employee credentials
router.use(AuthMiddleware.verifySuperAdmin as any);

router.get("/", UserController.list);
router.post("/", UserController.create);
router.put("/:id", UserController.update);
router.delete("/:id", UserController.delete);

export default router;
