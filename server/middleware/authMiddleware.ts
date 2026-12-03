import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import dotenv from "dotenv";

dotenv.config();

function getJwtSecret(): string {
  const secret = process.env.JWT_SECRET;
  if (!secret || !secret.trim()) {
    throw new Error("JWT_SECRET environment variable is not configured.");
  }
  return secret;
}

export interface AuthenticatedRequest extends Request {
  user?: {
    id: string;
    name: string;
    email: string;
    role: "super_admin" | "invoice_user";
  };
}

export const AuthMiddleware = {
  verifyToken(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({ message: "No token provided, authorization denied." });
    }

    const token = authHeader.split(" ")[1];
    try {
      const decoded = jwt.verify(token, getJwtSecret()) as {
        id: string;
        name: string;
        email: string;
        role: "super_admin" | "invoice_user";
      };
      req.user = decoded;
      next();
    } catch (err) {
      return res.status(401).json({ message: "Token is invalid or expired." });
    }
  },

  verifySuperAdmin(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    AuthMiddleware.verifyToken(req, res, () => {
      if (req.user && req.user.role === "super_admin") {
        next();
      } else {
        return res.status(403).json({ message: "Access denied. Super Admin role required." });
      }
    });
  }
};
