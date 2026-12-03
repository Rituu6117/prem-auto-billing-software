import { Request, Response } from "express";
import { ServiceModel } from "../models/serviceModel";

export const ServiceController = {
  async list(req: Request, res: Response) {
    try {
      const services = await ServiceModel.listAll();
      return res.json(services);
    } catch (err: any) {
      return res.status(500).json({ message: "Failed to list catalog services." });
    }
  },

  async getById(req: Request, res: Response) {
    try {
      const { id } = req.params;
      const service = await ServiceModel.findById(id);
      if (!service) {
        return res.status(404).json({ message: "Service item not found." });
      }
      return res.json(service);
    } catch (err: any) {
      return res.status(500).json({ message: "Failed to get service item." });
    }
  },

  async create(req: Request, res: Response) {
    try {
      const { serviceName, description, standardPrice, durationMinutes } = req.body;
      if (!serviceName || standardPrice === undefined) {
        return res.status(400).json({ message: "Service name and standard price are required." });
      }

      const service = await ServiceModel.create({
        serviceName,
        description: description || "",
        standardPrice: Number(standardPrice),
        durationMinutes: durationMinutes ? Number(durationMinutes) : 30,
      });

      return res.status(201).json({ message: "Service added to catalog successfully.", service });
    } catch (err: any) {
      return res.status(500).json({ message: "Failed to create catalog service." });
    }
  },

  async update(req: Request, res: Response) {
    try {
      const { id } = req.params;
      const { serviceName, description, standardPrice, durationMinutes } = req.body;

      const updates: any = {};
      if (serviceName !== undefined) updates.serviceName = serviceName;
      if (description !== undefined) updates.description = description;
      if (standardPrice !== undefined) updates.standardPrice = Number(standardPrice);
      if (durationMinutes !== undefined) updates.durationMinutes = Number(durationMinutes);

      const success = await ServiceModel.update(id, updates);
      if (!success) {
        return res.status(404).json({ message: "Service not found or no changes made." });
      }

      const updated = await ServiceModel.findById(id);
      return res.json({ message: "Service updated successfully.", service: updated });
    } catch (err: any) {
      return res.status(500).json({ message: "Failed to update catalog service." });
    }
  },

  async delete(req: Request, res: Response) {
    try {
      const { id } = req.params;
      const success = await ServiceModel.delete(id);
      if (!success) {
        return res.status(404).json({ message: "Service catalog item not found." });
      }
      return res.json({ message: "Service catalog item deleted successfully." });
    } catch (err: any) {
      return res.status(500).json({ message: "Failed to delete catalog service." });
    }
  }
};
