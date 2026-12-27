import { Request, Response } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import dotenv from "dotenv";
import { UserModel } from "../models/userModel";

dotenv.config();

function getJwtSecret(): string {
  const secret = process.env.JWT_SECRET;
  if (!secret || !secret.trim()) {
    throw new Error("JWT_SECRET environment variable is not configured.");
  }
  return secret;
}

// Auto-seed a default administrator if database is empty
async function seedDefaultAdmin() {
  try {
    const users = await UserModel.listAll();
    if (users.length === 0) {
      const defaultPassword = "admin123";
      const passwordHash = await bcrypt.hash(defaultPassword, 10);
      await UserModel.create({
        name: "Super Admin",
        email: "admin@premauto.com",
        passwordHash,
        role: "super_admin",
      });
      console.log("Seeded default Super Admin account: admin@premauto.com / admin123");
    }
  } catch (err: any) {
    console.error("Skipped default admin seed:", err?.message || err);
  }
}

// Run the seed check safely without causing unhandled rejections
seedDefaultAdmin().catch((err) => {
  console.error("Skipped default admin seed:", err?.message || err);
});

export const AuthController = {
  async register(req: Request, res: Response) {
    try {
      const { name, email, password, role } = req.body;

      if (!name || !email || !password || !role) {
        return res.status(400).json({ message: "All fields are required." });
      }

      const existingUser = await UserModel.findByEmail(email);
      if (existingUser) {
        return res.status(400).json({ message: "User already exists with this email." });
      }

      const passwordHash = await bcrypt.hash(password, 10);
      const newUser = await UserModel.create({
        name,
        email,
        passwordHash,
        role,
      });

      return res.status(201).json({
        message: "User registered successfully.",
        user: {
          id: newUser._id,
          name: newUser.name,
          email: newUser.email,
          role: newUser.role,
        }
      });
    } catch (err: any) {
      return res.status(500).json({ message: err.message || "Registration failed." });
    }
  },

  async login(req: Request, res: Response) {
    try {
      const { email, password } = req.body;

      if (!email || !password) {
        return res.status(400).json({ message: "Email and password are required." });
      }

      const user = await UserModel.findByEmail(email);
      if (!user) {
        return res.status(400).json({ message: "Invalid email or password." });
      }

      const isMatch = await bcrypt.compare(password, user.passwordHash);
      if (!isMatch) {
        return res.status(400).json({ message: "Invalid email or password." });
      }

      // Generate token
      const token = jwt.sign(
        {
          id: user._id,
          name: user.name,
          email: user.email,
          role: user.role,
        },
        getJwtSecret(),
        { expiresIn: "7d" }
      );

      return res.json({
        message: "Login successful.",
        token,
        user: {
          id: user._id,
          name: user.name,
          email: user.email,
          role: user.role,
        }
      });
    } catch (err: any) {
      return res.status(500).json({ message: err.message || "Login failed." });
    }
  },

  async getCurrentUser(req: any, res: Response) {
    try {
      if (!req.user) {
        return res.status(401).json({ message: "Unauthorized." });
      }
      const user = await UserModel.findById(req.user.id);
      if (!user) {
        return res.status(404).json({ message: "User not found." });
      }
      return res.json({
        user: {
          id: user._id,
          name: user.name,
          email: user.email,
          role: user.role,
        }
      });
    } catch (err: any) {
      return res.status(500).json({ message: "Failed to fetch user profile." });
    }
  },

  async updateProfile(req: any, res: Response) {
    try {
      if (!req.user) {
        return res.status(401).json({ message: "Unauthorized." });
      }
      const userId = req.user.id;
      const { name, email, password } = req.body;

      const user = await UserModel.findById(userId);
      if (!user) {
        return res.status(404).json({ message: "User not found." });
      }

      const updates: any = {};
      if (name !== undefined) updates.name = name;
      if (email !== undefined) {
        const existing = await UserModel.findByEmail(email);
        if (existing && existing._id !== userId) {
          return res.status(400).json({ message: "Email ID standard is already taken." });
        }
        updates.email = email.toLowerCase();
      }

      if (password) {
        updates.passwordHash = await bcrypt.hash(password, 10);
      }

      await UserModel.update(userId, updates);

      const updatedUser = await UserModel.findById(userId);
      return res.json({
        message: "Profile updated successfully.",
        user: {
          id: updatedUser?._id,
          name: updatedUser?.name,
          email: updatedUser?.email,
          role: updatedUser?.role,
        }
      });
    } catch (err: any) {
      return res.status(500).json({ message: "Failed to update profile." });
    }
  }
};
