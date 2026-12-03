import { Request, Response } from "express";
import { InventoryModel } from "../models/inventoryModel";

export const InventoryController = {
  async list(req: Request, res: Response) {
    try {
      const items = await InventoryModel.listAll();
      return res.json(items);
    } catch (err: any) {
      return res.status(500).json({ message: "Failed to load inventory." });
    }
  },

  async getById(req: Request, res: Response) {
    try {
      const { id } = req.params;
      const item = await InventoryModel.findById(id);
      if (!item) {
        return res.status(404).json({ message: "Item not found." });
      }
      return res.json(item);
    } catch (err: any) {
      return res.status(500).json({ message: "Failed to get item details." });
    }
  },

  async create(req: Request, res: Response) {
    try {
      const { partName, partNumber, quantity, minQuantity, salePrice, costPrice, category } = req.body;
      if (!partName || !category) {
        return res.status(400).json({ message: "Part Name and Category are required." });
      }

      const item = await InventoryModel.create({
        partName,
        partNumber: partNumber || "",
        quantity: Number(quantity ?? 0),
        minQuantity: Number(minQuantity ?? 5),
        salePrice: Number(salePrice ?? 0),
        costPrice: Number(costPrice ?? 0),
        category,
      });

      return res.status(201).json({ message: "Inventory item added successfully.", item });
    } catch (err: any) {
      return res.status(500).json({ message: "Failed to add inventory item." });
    }
  },

  async update(req: Request, res: Response) {
    try {
      const { id } = req.params;
      const { partName, partNumber, quantity, minQuantity, salePrice, costPrice, category } = req.body;

      const updates: any = {};
      if (partName !== undefined) updates.partName = partName;
      if (partNumber !== undefined) updates.partNumber = partNumber;
      if (quantity !== undefined) updates.quantity = Number(quantity);
      if (minQuantity !== undefined) updates.minQuantity = Number(minQuantity);
      if (salePrice !== undefined) updates.salePrice = Number(salePrice);
      if (costPrice !== undefined) updates.costPrice = Number(costPrice);
      if (category !== undefined) updates.category = category;

      const success = await InventoryModel.update(id, updates);
      if (!success) {
        return res.status(404).json({ message: "Item not found or no changes made." });
      }

      const updated = await InventoryModel.findById(id);
      return res.json({ message: "Inventory item updated successfully.", item: updated });
    } catch (err: any) {
      return res.status(500).json({ message: "Failed to update inventory item." });
    }
  },

  async adjustStock(req: Request, res: Response) {
    try {
      const { id } = req.params;
      const { adjustment } = req.body; // postive or negative number

      if (adjustment === undefined || isNaN(Number(adjustment))) {
        return res.status(400).json({ message: "Invalid adjustment amount." });
      }

      const success = await InventoryModel.adjustStock(id, Number(adjustment));
      if (!success) {
        return res.status(404).json({ message: "Item not found." });
      }

      const updated = await InventoryModel.findById(id);
      return res.json({ message: "Stock adjusted successfully.", item: updated });
    } catch (err: any) {
      return res.status(500).json({ message: "Failed to adjust stock." });
    }
  },

  async delete(req: Request, res: Response) {
    try {
      const { id } = req.params;
      const success = await InventoryModel.delete(id);
      if (!success) {
        return res.status(404).json({ message: "Item not found." });
      }
      return res.json({ message: "Inventory item deleted successfully." });
    } catch (err: any) {
      return res.status(500).json({ message: "Failed to delete inventory item." });
    }
  }
};
