import { Response } from "express";
import { InvoiceModel, InvoiceItem } from "../models/invoiceModel";
import { CustomerModel } from "../models/customerModel";
import { InventoryModel } from "../models/inventoryModel";
import { AuthenticatedRequest } from "../middleware/authMiddleware";

export const InvoiceController = {
  async list(req: AuthenticatedRequest, res: Response) {
    try {
      const invoices = await InvoiceModel.listAll();
      return res.json(invoices);
    } catch (err: any) {
      return res.status(500).json({ message: "Failed to load invoices." });
    }
  },

  async getById(req: AuthenticatedRequest, res: Response) {
    try {
      const { id } = req.params;
      const invoice = await InvoiceModel.findById(id);
      if (!invoice) {
        return res.status(404).json({ message: "Invoice not found." });
      }
      return res.json(invoice);
    } catch (err: any) {
      return res.status(500).json({ message: "Failed to get invoice." });
    }
  },

  async create(req: AuthenticatedRequest, res: Response) {
    try {
      const {
        customerName,
        customerMobile,
        bikeNumber,
        bikeModel,
        customerAddress,
        items, // InvoiceItem[]
        discountAmount,
        taxPercent,
        paymentMethod,
        status,
      } = req.body;

      if (!customerName || !customerMobile || !bikeNumber || !bikeModel || !items || !Array.isArray(items) || items.length === 0) {
        return res.status(400).json({ message: "Customer details, bike details, and at least one bill item are required." });
      }

      // 1. Find or create the customer in our system
      const customer = await CustomerModel.findOrCreate(
        customerName,
        customerMobile,
        bikeNumber,
        bikeModel
      );
      if (customerAddress && !customer.address) {
        await CustomerModel.update(customer._id!, { address: customerAddress });
      }

      // 2. Validate items and adjust stock for parts billed
      const processedItems: InvoiceItem[] = [];
      let calculatedSubtotal = 0;

      for (const billingItem of items) {
        const { type, itemId, quantity, unitPrice } = billingItem;
        const qty = Number(quantity || 1);
        const price = Number(unitPrice || 0);
        const itemTotal = qty * price;

        if (type === "part") {
          // Verify stock and decrement
          const part = await InventoryModel.findById(itemId);
          if (part) {
            // Decrement inventory stock
            await InventoryModel.adjustStock(itemId, -qty);
            processedItems.push({
              type: "part",
              itemId,
              name: part.partName,
              quantity: qty,
              unitPrice: price,
              totalPrice: itemTotal,
            });
          } else {
            // fallback in case of custom or manual items
            processedItems.push({
              type: "part",
              itemId,
              name: billingItem.name || "Custom Spare Part",
              quantity: qty,
              unitPrice: price,
              totalPrice: itemTotal,
            });
          }
        } else {
          // service type
          processedItems.push({
            type: "service",
            itemId,
            name: billingItem.name || "Repair Labor",
            quantity: qty,
            unitPrice: price,
            totalPrice: itemTotal,
          });
        }

        calculatedSubtotal += itemTotal;
      }

      // 3. Compute exact totals
      const discount = Number(discountAmount || 0);
      const taxRate = Number(taxPercent || 0);
      const taxableAmount = Math.max(0, calculatedSubtotal - discount);
      const taxAmount = parseFloat(((taxableAmount * taxRate) / 100).toFixed(2));
      const grandTotal = Math.max(0, taxableAmount + taxAmount);

      const creatorId = req.user ? req.user.id : "system";

      // 4. Create the Invoice document
      const invoice = await InvoiceModel.create({
        customerId: customer._id!,
        customerName: customer.name,
        customerMobile: customer.mobile,
        bikeNumber: customer.bikeNumber,
        bikeModel: customer.bikeModel,
        items: processedItems,
        subtotal: calculatedSubtotal,
        taxAmount,
        discountAmount: discount,
        grandTotal,
        paymentMethod: paymentMethod || "cash",
        status: status || "paid",
        createdBy: creatorId,
      });

      return res.status(201).json({
        message: "Invoice created successfully.",
        invoice,
      });
    } catch (err: any) {
      console.error("Error creating invoice:", err);
      return res.status(500).json({ message: "Failed to create invoice." });
    }
  },

  async delete(req: AuthenticatedRequest, res: Response) {
    try {
      const { id } = req.params;
      
      // Restoring stock levels is optional but professional. Let's do it!
      const invoice = await InvoiceModel.findById(id);
      if (invoice) {
        for (const item of invoice.items) {
          if (item.type === "part") {
            await InventoryModel.adjustStock(item.itemId, item.quantity);
          }
        }

        const success = await InvoiceModel.delete(id);
        if (!success) {
          return res.status(404).json({ message: "Invoice not found." });
        }

        // Check remaining invoices for this customer with robust fallback identifiers
        let customerId = invoice.customerId;
        let customer = null;
        if (customerId) {
          customer = await CustomerModel.findById(customerId);
        }
        if (!customer && invoice.bikeNumber) {
          customer = await CustomerModel.findByBikeNumber(invoice.bikeNumber);
        }
        if (!customer && invoice.customerMobile) {
          customer = await CustomerModel.findByMobile(invoice.customerMobile);
        }

        if (customer) {
          const targetId = customer._id;
          const allInvoices = await InvoiceModel.listAll();
          const remainingForCustomer = allInvoices.filter(inv => {
            if (targetId && inv.customerId === targetId) return true;
            if (customer && customer.bikeNumber && inv.bikeNumber?.toUpperCase() === customer.bikeNumber.toUpperCase()) return true;
            if (customer && customer.mobile && inv.customerMobile === customer.mobile) return true;
            return false;
          });

          if (remainingForCustomer.length === 0) {
            await CustomerModel.delete(customer._id!);
          }
        }

        return res.json({ message: "Invoice deleted successfully, stock restored, and customer cleaned up." });
      }

      return res.status(404).json({ message: "Invoice not found." });
    } catch (err: any) {
      return res.status(500).json({ message: "Failed to delete invoice." });
    }
  },

  async update(req: AuthenticatedRequest, res: Response) {
    try {
      const { id } = req.params;
      const {
        customerName,
        customerMobile,
        bikeNumber,
        bikeModel,
        customerAddress,
        items,
        discountAmount,
        taxPercent,
        paymentMethod,
        status,
      } = req.body;

      if (!customerName || !customerMobile || !bikeNumber || !bikeModel || !items || !Array.isArray(items) || items.length === 0) {
        return res.status(400).json({ message: "Customer details, bike details, and at least one bill item are required." });
      }

      const existingInvoice = await InvoiceModel.findById(id);
      if (!existingInvoice) {
        return res.status(404).json({ message: "Invoice not found." });
      }

      // 1. Restore old stock levels first
      for (const item of existingInvoice.items) {
        if (item.type === "part") {
          await InventoryModel.adjustStock(item.itemId, item.quantity);
        }
      }

      // 2. Find or create the customer in our system
      const customer = await CustomerModel.findOrCreate(
        customerName,
        customerMobile,
        bikeNumber,
        bikeModel
      );
      if (customerAddress && !customer.address) {
        await CustomerModel.update(customer._id!, { address: customerAddress });
      }

      // 3. Validate items and adjust stock for parts billed
      const processedItems: InvoiceItem[] = [];
      let calculatedSubtotal = 0;

      for (const billingItem of items) {
        const { type, itemId, quantity, unitPrice } = billingItem;
        const qty = Number(quantity || 1);
        const price = Number(unitPrice || 0);
        const itemTotal = qty * price;

        if (type === "part") {
          // Verify stock and decrement
          const part = await InventoryModel.findById(itemId);
          if (part) {
            // Decrement inventory stock
            await InventoryModel.adjustStock(itemId, -qty);
            processedItems.push({
              type: "part",
              itemId,
              name: part.partName,
              quantity: qty,
              unitPrice: price,
              totalPrice: itemTotal,
            });
          } else {
            // fallback in case of custom or manual items
            processedItems.push({
              type: "part",
              itemId,
              name: billingItem.name || "Custom Spare Part",
              quantity: qty,
              unitPrice: price,
              totalPrice: itemTotal,
            });
          }
        } else {
          // service type
          processedItems.push({
            type: "service",
            itemId,
            name: billingItem.name || "Repair Labor",
            quantity: qty,
            unitPrice: price,
            totalPrice: itemTotal,
          });
        }

        calculatedSubtotal += itemTotal;
      }

      // 4. Compute exact totals
      const discount = Number(discountAmount || 0);
      const taxRate = Number(taxPercent || 0);
      const taxableAmount = Math.max(0, calculatedSubtotal - discount);
      const taxAmount = parseFloat(((taxableAmount * taxRate) / 100).toFixed(2));
      const grandTotal = Math.max(0, taxableAmount + taxAmount);

      // 5. Update the Invoice document
      const updatedData = {
        customerId: customer._id!,
        customerName: customer.name,
        customerMobile: customer.mobile,
        bikeNumber: customer.bikeNumber,
        bikeModel: customer.bikeModel,
        items: processedItems,
        subtotal: calculatedSubtotal,
        taxAmount,
        discountAmount: discount,
        grandTotal,
        paymentMethod: paymentMethod || "cash",
        status: status || "paid",
      };

      await InvoiceModel.update(id, updatedData);
      const updatedInvoice = await InvoiceModel.findById(id);

      return res.json({
        message: "Invoice updated successfully.",
        invoice: updatedInvoice,
      });
    } catch (err: any) {
      console.error("Error updating invoice:", err);
      return res.status(500).json({ message: "Failed to update invoice." });
    }
  }
};
