import { Request, Response } from "express";
import { db, getDbStatus, seedJsonToMongo } from "../database/dbClient";

export const DbController = {
  async getStatus(req: Request, res: Response) {
    try {
      const status = await getDbStatus();
      return res.json(status);
    } catch (err: any) {
      return res.status(500).json({ message: "Failed to fetch database status." });
    }
  },

  async syncToMongo(req: Request, res: Response) {
    try {
      const { force } = req.body || {};
      const result = await seedJsonToMongo(Boolean(force));
      if (!result.success) {
        return res.status(400).json({ message: result.message || "Could not sync data to MongoDB." });
      }
      return res.json({ message: `Successfully synced local data to MongoDB! Total records migrated: ${result.totalSeeded}` });
    } catch (err: any) {
      return res.status(500).json({ message: "Failed to sync data to MongoDB." });
    }
  },

  async exportBackup(req: Request, res: Response) {
    try {
      const data = await db.getBackupData();
      
      // Set attachment header to download as a json file
      res.setHeader("Content-Disposition", `attachment; filename=prem_auto_backup_${Date.now()}.json`);
      res.setHeader("Content-Type", "application/json");
      return res.send(JSON.stringify(data, null, 2));
    } catch (err: any) {
      return res.status(500).json({ message: "Failed to compile database backup." });
    }
  },

  async importRestore(req: Request, res: Response) {
    try {
      const { backupData } = req.body;
      if (!backupData || typeof backupData !== "object") {
        return res.status(400).json({ message: "Invalid backup format. Must be a valid JSON backup object." });
      }

      // Basic validation of fields
      const requiredKeys = ["users", "customers", "inventory", "invoices", "bookings", "settings"];
      const missingKeys = requiredKeys.filter(key => !Object.prototype.hasOwnProperty.call(backupData, key));
      if (missingKeys.length > 0) {
        return res.status(400).json({ message: `Incompatible backup data. Missing collections: ${missingKeys.join(", ")}` });
      }

      await db.restoreBackupData(backupData);
      return res.json({ message: "Database restored successfully. All collections re-aligned." });
    } catch (err: any) {
      return res.status(500).json({ message: "Database restore failed. Ensure your JSON file is uncorrupted." });
    }
  }
};
