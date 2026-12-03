import { db } from "../database/dbClient";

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

export const CustomerModel = {
  async findByMobile(mobile: string): Promise<Customer | null> {
    return db.customers.findOne({ mobile }) as any as Promise<Customer | null>;
  },

  async findByBikeNumber(bikeNumber: string): Promise<Customer | null> {
    return db.customers.findOne({ bikeNumber: bikeNumber.toUpperCase() }) as any as Promise<Customer | null>;
  },

  async findById(id: string): Promise<Customer | null> {
    return db.customers.findOne({ _id: id }) as any as Promise<Customer | null>;
  },

  async create(customer: Omit<Customer, "_id">): Promise<Customer> {
    const cleanCustomer = {
      ...customer,
      bikeNumber: customer.bikeNumber.toUpperCase(),
    };
    return db.customers.insertOne(cleanCustomer) as any as Promise<Customer>;
  },

  async listAll(): Promise<Customer[]> {
    return db.customers.find({}) as any as Promise<Customer[]>;
  },

  async update(id: string, updates: Partial<Omit<Customer, "_id">>): Promise<boolean> {
    if (updates.bikeNumber) {
      updates.bikeNumber = updates.bikeNumber.toUpperCase();
    }
    const result = await db.customers.updateOne({ _id: id }, { $set: updates });
    return result.modifiedCount > 0;
  },

  async delete(id: string): Promise<boolean> {
    const result = await db.customers.deleteOne({ _id: id });
    return result.deletedCount > 0;
  },

  async findOrCreate(name: string, mobile: string, bikeNumber: string, bikeModel: string): Promise<Customer> {
    const existing = await this.findByBikeNumber(bikeNumber);
    if (existing) {
      // Update with latest model/mobile/name if changed
      await this.update(existing._id!, { name, mobile, bikeModel });
      return { ...existing, name, mobile, bikeModel };
    }
    return this.create({ name, mobile, bikeNumber, bikeModel });
  }
};
