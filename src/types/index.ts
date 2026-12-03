export interface User {
  id?: string;
  _id?: string;
  name: string;
  email: string;
  role: "super_admin" | "invoice_user";
  createdAt?: string;
}

export interface Customer {
  _id?: string;
  name: string;
  mobile: string;
  address?: string;
  bikeNumber: string;
  bikeModel: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface InventoryItem {
  _id?: string;
  partName: string;
  partNumber?: string;
  quantity: number;
  minQuantity: number;
  salePrice: number;
  costPrice: number;
  category: string;
  createdAt?: string;
}

export interface ServiceCatalogItem {
  _id?: string;
  serviceName: string;
  description?: string;
  standardPrice: number;
  durationMinutes?: number;
}

export interface InvoiceItem {
  type: "part" | "service";
  itemId: string;
  name: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
}

export interface Invoice {
  _id?: string;
  invoiceNumber: string;
  customerId: string;
  customerName: string;
  customerMobile: string;
  bikeNumber: string;
  bikeModel: string;
  items: InvoiceItem[];
  subtotal: number;
  taxAmount: number;
  discountAmount: number;
  grandTotal: number;
  paymentMethod: "cash" | "card" | "upi" | "unpaid";
  status: "paid" | "unpaid" | "partial";
  createdBy: string;
  createdAt?: string;
}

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
  preferredDate: string;
  preferredTime: string;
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

export interface SystemSettings {
  _id?: string;
  garageName: string;
  phone: string;
  address: string;
  whatsappTemplate: string;
  taxRatePercent: number;
  currency: string;
  upiId?: string;
  upiName?: string;
  settingsPin?: string;
}
