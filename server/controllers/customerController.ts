import { Request, Response } from "express";
import { CustomerModel } from "../models/customerModel";
import { InvoiceModel } from "../models/invoiceModel";

export const CustomerController = {
  async list(req: Request, res: Response) {
    try {
      const customers = await CustomerModel.listAll();
      return res.json(customers);
    } catch (err: any) {
      return res.status(500).json({ message: "Failed to list customers." });
    }
  },

  async getById(req: Request, res: Response) {
    try {
      const { id } = req.params;
      const customer = await CustomerModel.findById(id);
      if (!customer) {
        return res.status(404).json({ message: "Customer not found." });
      }
      return res.json(customer);
    } catch (err: any) {
      return res.status(500).json({ message: "Failed to get customer." });
    }
  },

  async getServiceHistory(req: Request, res: Response) {
    try {
      const { id } = req.params;
      const customer = await CustomerModel.findById(id);
      if (!customer) {
        return res.status(404).json({ message: "Customer not found." });
      }

      // Find all invoices for this customer
      const invoices = await InvoiceModel.findByCustomerId(id);
      return res.json({
        customer,
        invoices,
      });
    } catch (err: any) {
      return res.status(500).json({ message: "Failed to load customer service history." });
    }
  },

  async create(req: Request, res: Response) {
    try {
      const { name, mobile, address, bikeNumber, bikeModel } = req.body;
      if (!name || !mobile || !bikeNumber || !bikeModel) {
        return res.status(400).json({ message: "Name, mobile, bike number, and model are required." });
      }

      // Check duplicate bike number
      const existing = await CustomerModel.findByBikeNumber(bikeNumber);
      if (existing) {
        return res.status(400).json({ message: `A customer is already registered with bike number: ${bikeNumber.toUpperCase()}` });
      }

      const customer = await CustomerModel.create({ name, mobile, address, bikeNumber, bikeModel });
      return res.status(201).json({ message: "Customer created successfully.", customer });
    } catch (err: any) {
      return res.status(500).json({ message: "Failed to create customer." });
    }
  },

  async update(req: Request, res: Response) {
    try {
      const { id } = req.params;
      const { name, mobile, address, bikeNumber, bikeModel } = req.body;

      if (bikeNumber) {
        const existing = await CustomerModel.findByBikeNumber(bikeNumber);
        if (existing && existing._id !== id) {
          return res.status(400).json({ message: `Bike number ${bikeNumber.toUpperCase()} is already associated with another customer.` });
        }
      }

      const success = await CustomerModel.update(id, { name, mobile, address, bikeNumber, bikeModel });
      if (!success) {
        return res.status(404).json({ message: "Customer not found or no changes made." });
      }

      const updated = await CustomerModel.findById(id);
      return res.json({ message: "Customer updated successfully.", customer: updated });
    } catch (err: any) {
      return res.status(500).json({ message: "Failed to update customer." });
    }
  },

  async delete(req: Request, res: Response) {
    try {
      const { id } = req.params;
      const success = await CustomerModel.delete(id);
      if (!success) {
        return res.status(404).json({ message: "Customer not found." });
      }
      return res.json({ message: "Customer deleted successfully." });
    } catch (err: any) {
      return res.status(500).json({ message: "Failed to delete customer." });
    }
  }
};
