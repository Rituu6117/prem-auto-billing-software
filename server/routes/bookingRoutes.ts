import { Router } from "express";
import { BookingController } from "../controllers/bookingController";
import { AuthMiddleware } from "../middleware/authMiddleware";

const router = Router();

// Public booking endpoints (No Auth Required)
router.post("/public", BookingController.publicCreate);
router.post("/", BookingController.publicCreate);
router.get("/public/track", BookingController.publicTrack);

// Administrative workflows (Auth Required)
router.get("/", AuthMiddleware.verifyToken as any, BookingController.list);
router.get("/:id", AuthMiddleware.verifyToken as any, BookingController.getById);
router.put("/:id/status", AuthMiddleware.verifyToken as any, BookingController.updateStatus);
router.delete("/:id", AuthMiddleware.verifySuperAdmin as any, BookingController.delete);

export default router;
