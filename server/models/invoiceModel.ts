import { db } from "../database/dbClient";

export interface InvoiceItem {
  type: "part" | "service";
  itemId: string; // references InventoryItem or ServiceCatalogItem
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
  createdBy: string; // UserId
  createdAt?: string;
  updatedAt?: string;
}

export const InvoiceModel = {
  async findById(id: string): Promise<Invoice | null> {
    return db.invoices.findOne({ _id: id }) as any as Promise<Invoice | null>;
  },

  async findByInvoiceNumber(invoiceNumber: string): Promise<Invoice | null> {
    return db.invoices.findOne({ invoiceNumber }) as any as Promise<Invoice | null>;
  },

  async create(invoice: Omit<Invoice, "_id" | "invoiceNumber">): Promise<Invoice> {
    // Generate simple sequential invoice number based on timestamps or random
    const count = await db.invoices.countDocuments({});
    const invoiceNumber = `PREM-${new Date().getFullYear()}-${String(count + 1).padStart(5, "0")}`;
    const cleanInvoice = {
      ...invoice,
      invoiceNumber,
    };
    return db.invoices.insertOne(cleanInvoice) as any as Promise<Invoice>;
  },

  async listAll(): Promise<Invoice[]> {
    return db.invoices.find({}) as any as Promise<Invoice[]>;
  },

  async findByCustomerMobile(mobile: string): Promise<Invoice[]> {
    return db.invoices.find({ customerMobile: mobile }) as any as Promise<Invoice[]>;
  },

  async findByCustomerId(customerId: string): Promise<Invoice[]> {
    return db.invoices.find({ customerId }) as any as Promise<Invoice[]>;
  },

  async delete(id: string): Promise<boolean> {
    const result = await db.invoices.deleteOne({ _id: id });
    return result.deletedCount > 0;
  },

  async update(id: string, invoice: Partial<Invoice>): Promise<boolean> {
    const result = await db.invoices.updateOne({ _id: id }, invoice);
    return result.modifiedCount > 0;
  }
};
