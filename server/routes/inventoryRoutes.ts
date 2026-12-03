import { Router } from "express";
import { InventoryController } from "../controllers/inventoryController";
import { AuthMiddleware } from "../middleware/authMiddleware";

const router = Router();

// All inventory routes require authentication
router.use(AuthMiddleware.verifyToken as any);

router.get("/", InventoryController.list);
router.get("/:id", InventoryController.getById);

// Operations for creating, updating, and adjusting inventory can be done by authenticated operators
router.post("/", InventoryController.create);
router.put("/:id", InventoryController.update);
router.post("/:id/adjust", InventoryController.adjustStock);
router.delete("/:id", AuthMiddleware.verifySuperAdmin as any, InventoryController.delete);

export default router;
