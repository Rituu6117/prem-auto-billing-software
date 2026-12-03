import { db } from "../database/dbClient";

export interface Booking {
  _id?: string;
  bookingId?: string;
  customerName: string;
  mobile: string;
  email?: string;
  bikeNumber: string;
  bikeBrand?: string;
  bikeModel: string;
  serviceType: string;
  pickupRequired?: boolean;
  preferredDate: string; // YYYY-MM-DD
  preferredTime: string; // HH:MM or slot
  address?: string;
  problemDescription?: string;
  bikePhotoUrl?: string;
  location?: {
    latitude?: number;
    longitude?: number;
    accuracy?: number;
    googleMapsUrl?: string;
  };
  status: "pending" | "accepted" | "in_progress" | "completed" | "cancelled" | "rejected" | string;
  createdAt?: string;
  updatedAt?: string;
}

export const BookingModel = {
  async findById(id: string): Promise<Booking | null> {
    let item = (await db.bookings.findOne({ _id: id })) as any as Booking | null;
    if (!item) {
      item = (await db.bookings.findOne({ bookingId: id })) as any as Booking | null;
    }
    return item;
  },

  async findByBookingId(bookingId: string): Promise<Booking | null> {
    return (await db.bookings.findOne({ bookingId })) as any as Promise<Booking | null>;
  },

  async create(booking: Omit<Booking, "_id">): Promise<Booking> {
    const cleanBooking: Booking = {
      ...booking,
      bookingId: booking.bookingId || `PREM-${Math.floor(1000 + Math.random() * 9000)}`,
      bikeNumber: (booking.bikeNumber || "").toUpperCase().trim(),
      status: (booking.status || "pending").toLowerCase(),
      createdAt: booking.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    return db.bookings.insertOne(cleanBooking) as any as Promise<Booking>;
  },

  async listAll(): Promise<Booking[]> {
    const items = (await db.bookings.find({})) as any as Booking[];
    return items.sort((a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime());
  },

  async updateStatus(id: string, status: string): Promise<boolean> {
    const normalizedStatus = status.toLowerCase();
    let result = await db.bookings.updateOne(
      { _id: id },
      { $set: { status: normalizedStatus, updatedAt: new Date().toISOString() } }
    );
    if (result.modifiedCount === 0) {
      result = await db.bookings.updateOne(
        { bookingId: id },
        { $set: { status: normalizedStatus, updatedAt: new Date().toISOString() } }
      );
    }
    return result.modifiedCount > 0;
  },

  async delete(id: string): Promise<boolean> {
    let result = await db.bookings.deleteOne({ _id: id });
    if (result.deletedCount === 0) {
      result = await db.bookings.deleteOne({ bookingId: id });
    }
    return result.deletedCount > 0;
  }
};
