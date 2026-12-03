import { Router } from "express";
import { CustomerController } from "../controllers/customerController";
import { AuthMiddleware } from "../middleware/authMiddleware";

const router = Router();

// All customer routes require authentication
router.use(AuthMiddleware.verifyToken as any);

router.get("/", CustomerController.list);
router.get("/:id", CustomerController.getById);
router.get("/:id/history", CustomerController.getServiceHistory);
router.post("/", CustomerController.create);
router.put("/:id", CustomerController.update);
router.delete("/:id", CustomerController.delete);

export default router;
