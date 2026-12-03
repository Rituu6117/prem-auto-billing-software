import { Router } from "express";
import { InvoiceController } from "../controllers/invoiceController";
import { AuthMiddleware } from "../middleware/authMiddleware";

const router = Router();

// Expose public endpoint for customer WhatsApp share link
router.get("/public/:id", InvoiceController.getById);

// Invoicing requires at least Invoice User authentication
router.use(AuthMiddleware.verifyToken as any);

router.get("/", InvoiceController.list);
router.get("/:id", InvoiceController.getById);
router.post("/", InvoiceController.create);
router.put("/:id", InvoiceController.update);

// Deleting an invoice (and restoring inventory stock) is available to authenticated users
router.delete("/:id", InvoiceController.delete);

export default router;
