import { MongoClient } from "mongodb";
import fs from "fs/promises";
import dotenv from "dotenv";

dotenv.config();

const uri = process.env.MONGODB_URI || "mongodb://localhost:27017";
const dbName = process.env.MONGODB_DB_NAME || "prem_auto";

async function main() {
  const client = new MongoClient(uri);
  await client.connect();
  const coll = client.db(dbName).collection("inventory");
  const items = await coll.find().toArray();
  console.log(`Found ${items.length} inventory items to normalize.`);

  for (const item of items) {
    let salePrice = 0;
    if (item.salePrice !== undefined && !isNaN(Number(item.salePrice))) {
      salePrice = Number(item.salePrice);
    } else if (item.Price !== undefined) {
      const num = parseFloat(String(item.Price).replace(/[^\d.]/g, ""));
      salePrice = isNaN(num) ? 0 : num;
    } else if (item.price !== undefined) {
      const num = parseFloat(String(item.price).replace(/[^\d.]/g, ""));
      salePrice = isNaN(num) ? 0 : num;
    }

    const updates: Record<string, any> = {
      partName: item.partName || "Spare Part",
      salePrice: salePrice,
      costPrice: Number(item.costPrice || 0),
      quantity: item.quantity !== undefined && !isNaN(Number(item.quantity)) ? Number(item.quantity) : 20,
      minQuantity: Number(item.minQuantity || 5),
      category: item.category || "General Spares",
      updatedAt: new Date().toISOString(),
    };

    await coll.updateOne({ _id: item._id }, { $set: updates });
  }

  const updatedItems = await coll.find().toArray();
  const jsonItems = updatedItems.map((d) => ({
    ...d,
    _id: d._id.toString(),
  }));
  await fs.writeFile("data/inventory.json", JSON.stringify(jsonItems, null, 2), "utf-8");
  console.log(`Successfully normalized ${updatedItems.length} items in MongoDB and synced to data/inventory.json!`);

  // Also upgrade user Ritesh to super_admin so all features are unlocked
  await client.db(dbName).collection("users").updateOne(
    { email: "umbrajeritesh@gmail.com" },
    { $set: { role: "super_admin", updatedAt: new Date().toISOString() } }
  );
  console.log("Upgraded Ritesh to super_admin in MongoDB.");

  await client.close();
}

main().catch(console.error);
