import { Request, Response } from "express";
import { InvoiceModel } from "../models/invoiceModel";
import { BookingModel } from "../models/bookingModel";
import { InventoryModel } from "../models/inventoryModel";
import { CustomerModel } from "../models/customerModel";

export const ReportController = {
  async getDashboardStats(req: Request, res: Response) {
    try {
      const invoices = await InvoiceModel.listAll();
      const bookings = await BookingModel.listAll();
      const inventory = await InventoryModel.listAll();
      const customers = await CustomerModel.listAll();

      // Computations
      const totalRevenue = invoices.reduce((sum, inv) => sum + (inv.status === "paid" ? inv.grandTotal : 0), 0);
      const totalInvoices = invoices.length;
      const pendingBookings = bookings.filter(b => (b.status || "").toLowerCase() === "pending").length;
      const lowStockItems = inventory.filter(item => item.quantity <= item.minQuantity).length;

      // Recent bookings (last 5)
      const sortedBookings = [...bookings]
        .sort((a, b) => new Date(b.createdAt || "").getTime() - new Date(a.createdAt || "").getTime())
        .slice(0, 5);

      // Recent invoices (last 5)
      const sortedInvoices = [...invoices]
        .sort((a, b) => new Date(b.createdAt || "").getTime() - new Date(a.createdAt || "").getTime())
        .slice(0, 5);

      // Inventory valuation
      const totalInventoryCost = inventory.reduce((sum, item) => sum + (item.quantity * item.costPrice), 0);
      const totalInventoryValue = inventory.reduce((sum, item) => sum + (item.quantity * item.salePrice), 0);
      const potentialInventoryProfit = totalInventoryValue - totalInventoryCost;

      // Service popularity
      const serviceCounts: Record<string, number> = {};
      invoices.forEach(inv => {
        inv.items.forEach(item => {
          if (item.type === "service") {
            serviceCounts[item.name] = (serviceCounts[item.name] || 0) + item.quantity;
          }
        });
      });
      const popularServices = Object.keys(serviceCounts).map(name => ({
        name,
        count: serviceCounts[name]
      })).sort((a, b) => b.count - a.count).slice(0, 5);

      // Monthly sales analytics
      const salesByMonth: Record<string, number> = {};
      invoices.forEach(inv => {
        if (inv.createdAt) {
          const date = new Date(inv.createdAt);
          const monthYear = date.toLocaleString("default", { month: "short", year: "2-digit" });
          salesByMonth[monthYear] = (salesByMonth[monthYear] || 0) + inv.grandTotal;
        }
      });
      const monthlySales = Object.keys(salesByMonth).map(month => ({
        month,
        amount: salesByMonth[month]
      }));

      return res.json({
        totalRevenue,
        totalInvoices,
        pendingBookings,
        lowStockItems,
        totalCustomers: customers.length,
        recentBookings: sortedBookings,
        recentInvoices: sortedInvoices,
        inventoryValuation: {
          cost: totalInventoryCost,
          value: totalInventoryValue,
          profit: potentialInventoryProfit,
        },
        popularServices,
        monthlySales,
      });
    } catch (err: any) {
      console.error("Dashboard stats generation failed:", err);
      return res.status(500).json({ message: "Failed to generate dashboard statistics." });
    }
  }
};
