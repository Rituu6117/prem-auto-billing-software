import { Request, Response } from "express";
import bcrypt from "bcryptjs";
import { UserModel } from "../models/userModel";

export const UserController = {
  async list(req: Request, res: Response) {
    try {
      const users = await UserModel.listAll();
      const safeUsers = users.map(u => ({
        id: u._id,
        name: u.name,
        email: u.email,
        role: u.role,
        createdAt: u.createdAt,
      }));
      return res.json(safeUsers);
    } catch (err: any) {
      return res.status(500).json({ message: "Failed to list users." });
    }
  },

  async create(req: Request, res: Response) {
    try {
      const { name, email, password, role } = req.body;
      if (!name || !email || !password || !role) {
        return res.status(400).json({ message: "Name, email, password, and role are required." });
      }

      const existing = await UserModel.findByEmail(email);
      if (existing) {
        return res.status(400).json({ message: "Email is already registered." });
      }

      const passwordHash = await bcrypt.hash(password, 10);
      const user = await UserModel.create({
        name,
        email,
        passwordHash,
        role,
      });

      return res.status(201).json({
        message: "User created successfully.",
        user: {
          id: user._id,
          name: user.name,
          email: user.email,
          role: user.role,
        }
      });
    } catch (err: any) {
      return res.status(500).json({ message: "Failed to create user." });
    }
  },

  async update(req: Request, res: Response) {
    try {
      const { id } = req.params;
      const { name, email, password, role } = req.body;

      const updates: any = {};
      if (name !== undefined) updates.name = name;
      if (email !== undefined) {
        const existing = await UserModel.findByEmail(email);
        if (existing && existing._id !== id) {
          return res.status(400).json({ message: "Email is already in use by another user." });
        }
        updates.email = email;
      }
      if (role !== undefined) updates.role = role;
      if (password) {
        updates.passwordHash = await bcrypt.hash(password, 10);
      }

      const success = await UserModel.update(id, updates);
      if (!success) {
        return res.status(404).json({ message: "User not found or no changes made." });
      }

      const updated = await UserModel.findById(id);
      return res.json({
        message: "User updated successfully.",
        user: {
          id: updated?._id,
          name: updated?.name,
          email: updated?.email,
          role: updated?.role,
        }
      });
    } catch (err: any) {
      return res.status(500).json({ message: "Failed to update user." });
    }
  },

  async delete(req: Request, res: Response) {
    try {
      const { id } = req.params;

      // Prevent self-deletion of current super admin
      const currentUserId = (req as any).user?.id;
      if (id === currentUserId) {
        return res.status(400).json({ message: "You cannot delete your own active administrator account." });
      }

      const success = await UserModel.delete(id);
      if (!success) {
        return res.status(404).json({ message: "User not found." });
      }
      return res.json({ message: "User deleted successfully." });
    } catch (err: any) {
      return res.status(500).json({ message: "Failed to delete user." });
    }
  }
};
