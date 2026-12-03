import { db } from "../database/dbClient";

export interface SystemSettings {
  _id?: string;
  garageName: string;
  phone: string;
  address: string;
  whatsappTemplate: string; // Dynamic message structure
  taxRatePercent: number; // default e.g. 5 or 18%
  currency: string; // e.g., "INR" or "Rs."
  upiId?: string;
  upiName?: string;
  settingsPin?: string;
  createdAt?: string;
  updatedAt?: string;
}

const DEFAULT_SETTINGS: SystemSettings = {
  _id: "system_config",
  garageName: "Prem Auto Service Center",
  phone: "+91 98765 43210",
  address: "Prem Auto Service Center, Shop No. 3, Near Highway Crossing, Main Road, Pune, Maharashtra",
  whatsappTemplate: "Hello {customerName}, your bike {bikeNumber} has been serviced at *Prem Auto Service Center*. Total amount due is *Rs. {grandTotal}*. Access your invoice here: {invoiceUrl}. Thank you for choosing us!",
  taxRatePercent: 0,
  currency: "INR",
  upiId: "premauto@ybl",
  upiName: "Prem Auto Service Center",
  settingsPin: "1234",
};

export const SettingsModel = {
  async getSettings(): Promise<SystemSettings> {
    const settings = await db.settings.findOne({ _id: "system_config" });
    if (!settings) {
      await db.settings.insertOne(DEFAULT_SETTINGS);
      return DEFAULT_SETTINGS;
    }
    return settings as any as SystemSettings;
  },

  async updateSettings(updates: Partial<Omit<SystemSettings, "_id">>): Promise<SystemSettings> {
    const settings = await this.getSettings();
    await db.settings.updateOne({ _id: "system_config" }, { $set: updates });
    return { ...settings, ...updates };
  }
};
