import { db } from "../database/dbClient";

export interface User {
  _id?: string;
  name: string;
  email: string;
  passwordHash: string;
  role: "super_admin" | "invoice_user";
  createdAt?: string;
  updatedAt?: string;
}

export const UserModel = {
  async findByEmail(email: string): Promise<User | null> {
    return db.users.findOne({ email: email.toLowerCase() }) as any as Promise<User | null>;
  },

  async findById(id: string): Promise<User | null> {
    return db.users.findOne({ _id: id }) as any as Promise<User | null>;
  },

  async create(user: Omit<User, "_id">): Promise<User> {
    const cleanUser = {
      ...user,
      email: user.email.toLowerCase(),
    };
    return db.users.insertOne(cleanUser) as any as Promise<User>;
  },

  async listAll(): Promise<User[]> {
    return db.users.find({}) as any as Promise<User[]>;
  },

  async update(id: string, updates: Partial<Omit<User, "_id">>): Promise<boolean> {
    const result = await db.users.updateOne({ _id: id }, { $set: updates });
    return result.modifiedCount > 0;
  },

  async delete(id: string): Promise<boolean> {
    const result = await db.users.deleteOne({ _id: id });
    return result.deletedCount > 0;
  },
};
