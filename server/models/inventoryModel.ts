import { db } from "../database/dbClient";

export interface InventoryItem {
  _id?: string;
  partName: string;
  partNumber?: string;
  quantity: number;
  minQuantity: number; // Alerts when stock is low
  salePrice: number;
  costPrice: number;
  category: string; // e.g., Oil, Engine Parts, Electrical, Suspension
  createdAt?: string;
  updatedAt?: string;
}

export const InventoryModel = {
  async findById(id: string): Promise<InventoryItem | null> {
    return db.inventory.findOne({ _id: id }) as any as Promise<InventoryItem | null>;
  },

  async create(item: Omit<InventoryItem, "_id">): Promise<InventoryItem> {
    return db.inventory.insertOne(item) as any as Promise<InventoryItem>;
  },

  async listAll(): Promise<InventoryItem[]> {
    return db.inventory.find({}) as any as Promise<InventoryItem[]>;
  },

  async update(id: string, updates: Partial<Omit<InventoryItem, "_id">>): Promise<boolean> {
    const result = await db.inventory.updateOne({ _id: id }, { $set: updates });
    return result.modifiedCount > 0;
  },

  async delete(id: string): Promise<boolean> {
    const result = await db.inventory.deleteOne({ _id: id });
    return result.deletedCount > 0;
  },

  async adjustStock(id: string, delta: number): Promise<boolean> {
    const item = await this.findById(id);
    if (!item) return false;
    const newQty = Math.max(0, item.quantity + delta);
    return this.update(id, { quantity: newQty });
  }
};
