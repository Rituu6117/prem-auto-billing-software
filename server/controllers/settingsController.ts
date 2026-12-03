import { Request, Response } from "express";
import { SettingsModel } from "../models/settingsModel";

export const SettingsController = {
  async get(req: Request, res: Response) {
    try {
      const settings = await SettingsModel.getSettings();
      return res.json(settings);
    } catch (err: any) {
      return res.status(500).json({ message: "Failed to load system settings." });
    }
  },

  async update(req: Request, res: Response) {
    try {
      const { garageName, phone, address, whatsappTemplate, taxRatePercent, currency, upiId, upiName, settingsPin } = req.body;
      const updates: any = {};
      if (garageName !== undefined) updates.garageName = garageName;
      if (phone !== undefined) updates.phone = phone;
      if (address !== undefined) updates.address = address;
      if (whatsappTemplate !== undefined) updates.whatsappTemplate = whatsappTemplate;
      if (taxRatePercent !== undefined) updates.taxRatePercent = Number(taxRatePercent || 0);
      if (currency !== undefined) updates.currency = currency;
      if (upiId !== undefined) updates.upiId = upiId;
      if (upiName !== undefined) updates.upiName = upiName;
      if (settingsPin !== undefined) updates.settingsPin = settingsPin;

      const updated = await SettingsModel.updateSettings(updates);
      return res.json({ message: "Settings updated successfully.", settings: updated });
    } catch (err: any) {
      return res.status(500).json({ message: "Failed to update system settings." });
    }
  }
};
