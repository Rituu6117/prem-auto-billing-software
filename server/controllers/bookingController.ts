import { Request, Response } from "express";
import { BookingModel } from "../models/bookingModel";

export const BookingController = {
  async list(req: Request, res: Response) {
    try {
      const bookings = await BookingModel.listAll();
      return res.json(bookings);
    } catch (err: any) {
      return res.status(500).json({ message: "Failed to list bookings." });
    }
  },

  async getById(req: Request, res: Response) {
    try {
      const { id } = req.params;
      const booking = await BookingModel.findById(id);
      if (!booking) {
        return res.status(404).json({ message: "Booking not found." });
      }
      return res.json(booking);
    } catch (err: any) {
      return res.status(500).json({ message: "Failed to load booking details." });
    }
  },

  // Public booking endpoint (No auth required)
  async publicCreate(req: Request, res: Response) {
    try {
      const {
        customerName,
        mobile,
        mobileNumber,
        bikeNumber,
        bikeBrand,
        bikeModel,
        serviceType,
        pickupRequired,
        preferredDate,
        preferredTime,
        address,
        problemDescription,
        email,
        bikePhotoUrl,
        location,
        bookingId,
        id,
      } = req.body;

      const finalMobile = (mobile || mobileNumber || "").toString().trim();
      const finalBookingId = bookingId || id;
      const finalBrand = (bikeBrand || "").toString().trim();
      const rawModel = (bikeModel || "").toString().trim();
      const finalModel = rawModel || finalBrand || "Standard Bike";

      if (!customerName || !finalMobile || !bikeNumber || !serviceType || !preferredDate || !preferredTime) {
        return res.status(400).json({
          message: "Missing required booking details (Customer Name, Mobile, Bike Number, Service, Date, Time).",
        });
      }

      // Check if duplicate booking already exists by bookingId
      if (finalBookingId) {
        const existing = await BookingModel.findByBookingId(finalBookingId);
        if (existing) {
          return res.status(200).json({
            message: "Booking request already registered.",
            booking: existing,
          });
        }
      }

      // Check if duplicate active booking exists for the same bike number and mobile on the same date
      const allBookings = await BookingModel.listAll();
      const cleanPlate = bikeNumber.toString().toUpperCase().trim();
      const recentDup = allBookings.find(
        (b) =>
          b.bikeNumber === cleanPlate &&
          b.mobile === finalMobile &&
          b.preferredDate === preferredDate &&
          ["pending", "accepted", "in_progress"].includes((b.status || "").toLowerCase())
      );
      if (recentDup) {
        return res.status(200).json({
          message: "A booking for this bike and date is already in queue.",
          booking: recentDup,
        });
      }

      const booking = await BookingModel.create({
        bookingId: finalBookingId,
        customerName: customerName.toString().trim(),
        mobile: finalMobile,
        email: email ? email.toString().trim() : undefined,
        bikeNumber: cleanPlate,
        bikeBrand: finalBrand || undefined,
        bikeModel: finalModel,
        serviceType: serviceType.toString().trim(),
        pickupRequired: Boolean(pickupRequired),
        preferredDate: preferredDate.toString().trim(),
        preferredTime: preferredTime.toString().trim(),
        address: address ? address.toString().trim() : "",
        problemDescription: problemDescription ? problemDescription.toString().trim() : "",
        bikePhotoUrl: bikePhotoUrl || undefined,
        location: location || undefined,
        status: "pending",
      });

      return res.status(201).json({
        message: "Your service booking request has been submitted successfully!",
        booking,
      });
    } catch (err: any) {
      console.error("Booking publicCreate error:", err);
      return res.status(500).json({ message: "Failed to submit booking request." });
    }
  },

  // Update status (Auth required)
  async updateStatus(req: Request, res: Response) {
    try {
      const { id } = req.params;
      const { status } = req.body;

      if (!status) {
        return res.status(400).json({ message: "Status is required." });
      }

      const validStatuses = ["pending", "accepted", "in_progress", "completed", "cancelled", "rejected", "approved"];
      if (!validStatuses.includes(status.toLowerCase())) {
        return res.status(400).json({ message: "Invalid booking status." });
      }

      const normalizedStatus = status.toLowerCase() === "approved" ? "accepted" : status.toLowerCase();

      const success = await BookingModel.updateStatus(id, normalizedStatus);
      if (!success) {
        return res.status(404).json({ message: "Booking not found." });
      }

      const updated = await BookingModel.findById(id);
      return res.json({ message: `Booking marked as ${normalizedStatus} successfully.`, booking: updated });
    } catch (err: any) {
      return res.status(500).json({ message: "Failed to update booking status." });
    }
  },

  // Delete booking (Auth required)
  async delete(req: Request, res: Response) {
    try {
      const { id } = req.params;
      const success = await BookingModel.delete(id);
      if (!success) {
        return res.status(404).json({ message: "Booking not found." });
      }
      return res.json({ message: "Booking request deleted." });
    } catch (err: any) {
      return res.status(500).json({ message: "Failed to delete booking." });
    }
  },
};
