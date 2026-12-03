import { db } from "../database/dbClient";

export interface ServiceCatalogItem {
  _id?: string;
  serviceName: string;
  description?: string;
  standardPrice: number;
  durationMinutes?: number;
  createdAt?: string;
  updatedAt?: string;
}

export const ServiceModel = {
  async findById(id: string): Promise<ServiceCatalogItem | null> {
    return db.services.findOne({ _id: id }) as any as Promise<ServiceCatalogItem | null>;
  },

  async create(service: Omit<ServiceCatalogItem, "_id">): Promise<ServiceCatalogItem> {
    return db.services.insertOne(service) as any as Promise<ServiceCatalogItem>;
  },

  async listAll(): Promise<ServiceCatalogItem[]> {
    return db.services.find({}) as any as Promise<ServiceCatalogItem[]>;
  },

  async update(id: string, updates: Partial<Omit<ServiceCatalogItem, "_id">>): Promise<boolean> {
    const result = await db.services.updateOne({ _id: id }, { $set: updates });
    return result.modifiedCount > 0;
  },

  async delete(id: string): Promise<boolean> {
    const result = await db.services.deleteOne({ _id: id });
    return result.deletedCount > 0;
  }
};
