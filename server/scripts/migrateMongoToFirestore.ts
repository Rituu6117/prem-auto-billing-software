import fs from "node:fs";
import readline from "node:readline";
import { MongoClient } from "mongodb";
import { cert, getApps, initializeApp } from "firebase-admin/app";
import { Firestore, Timestamp, getFirestore } from "firebase-admin/firestore";

const MONGO_URI = process.env.MONGODB_URI || "mongodb://localhost:27017";
const MONGO_DB_NAME = process.env.MONGODB_DB_NAME || "prem_auto";
const FIREBASE_PROJECT_ID = process.env.FIREBASE_PROJECT_ID || "prem-auto-database";
const SERVICE_ACCOUNT_PATH =
  process.env.FIREBASE_SERVICE_ACCOUNT_PATH ||
  "C:\\Prem Auto\\firebase-keys\\firebase-service-account.json";

const TARGET_COLLECTIONS = [
  "inventory",
  "bookings",
  "customers",
  "invoices",
  "users",
  "settings",
] as const;

const BATCH_LIMIT = 400;

interface CollectionReport {
  collection: string;
  mongoCount: number;
  imported: number;
  skipped: number;
  overwritten: number;
  failed: number;
  firestoreCountAfter: number;
}

function isValidFirestoreDocId(id: string): boolean {
  if (!id || id === "." || id === "..") return false;
  if (id.includes("/")) return false;
  if (/^__.*__$/.test(id)) return false;
  if (Buffer.byteLength(id, "utf8") > 1500) return false;
  return true;
}

function convertBsonValue(value: any): any {
  if (value === null || value === undefined) {
    return value;
  }

  if (value instanceof Date) {
    return Timestamp.fromDate(value);
  }

  if (Array.isArray(value)) {
    return value.map((item) => {
      const converted = convertBsonValue(item);
      return converted === undefined ? null : converted;
    });
  }

  if (typeof value === "object") {
    const bsonType = value._bsontype as string | undefined;

    if (bsonType === "ObjectId" || bsonType === "ObjectID") {
      return typeof value.toHexString === "function"
        ? value.toHexString()
        : String(value);
    }

    if (bsonType === "Decimal128" || bsonType === "Double" || bsonType === "Int32") {
      const num = Number(value.toString());
      return Number.isFinite(num) ? num : value.toString();
    }

    if (bsonType === "Long") {
      const num = typeof value.toNumber === "function" ? value.toNumber() : Number(value);
      return Number.isSafeInteger(num) ? num : value.toString();
    }

    if (bsonType === "Timestamp") {
      const seconds = typeof value.getHighBits === "function" ? value.getHighBits() : 0;
      return Timestamp.fromMillis(seconds * 1000);
    }

    if (bsonType === "Binary") {
      if (Buffer.isBuffer(value.buffer)) return Uint8Array.from(value.buffer);
      if (typeof value.value === "function") return Uint8Array.from(value.value(true));
      return String(value);
    }

    if (bsonType === "UUID") {
      return value.toString();
    }

    if (bsonType === "BSONRegExp") {
      return value.pattern;
    }

    if (bsonType === "Code" || bsonType === "Symbol" || bsonType === "MinKey" || bsonType === "MaxKey") {
      return String(value.code ?? value.value ?? bsonType);
    }

    const result: Record<string, any> = {};
    for (const [key, nestedVal] of Object.entries(value)) {
      if (nestedVal === undefined) continue;
      const converted = convertBsonValue(nestedVal);
      if (converted !== undefined) {
        let safeKey = key;
        if (safeKey === "") {
          safeKey = Object.prototype.hasOwnProperty.call(value, "value") ? "_empty" : "value";
        } else if (/^__.*__$/.test(safeKey)) {
          safeKey = `reserved_${safeKey}`;
        }
        result[safeKey] = converted;
      }
    }
    return result;
  }

  return value;
}

function initFirebaseFirestore(): Firestore {
  if (!fs.existsSync(SERVICE_ACCOUNT_PATH)) {
    throw new Error(`Firebase service account file not found at: ${SERVICE_ACCOUNT_PATH}`);
  }

  if (getApps().length === 0) {
    const rawKey = fs.readFileSync(SERVICE_ACCOUNT_PATH, "utf-8");
    const serviceAccount = JSON.parse(rawKey);
    initializeApp({
      credential: cert(serviceAccount),
      projectId: FIREBASE_PROJECT_ID,
    });
  }

  const firestore = getFirestore();
  firestore.settings({ ignoreUndefinedProperties: true });
  return firestore;
}

async function promptOverwriteConfirmation(): Promise<boolean> {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });
  const answer = await new Promise<string>((resolve) => {
    rl.question(
      'WARNING: "--overwrite" requested. Type "YES" to confirm overwriting existing Firestore documents: ',
      (ans) => resolve(ans.trim())
    );
  });
  rl.close();
  return answer === "YES";
}

function chunkArray<T>(items: T[], size: number): T[][] {
  const chunks: T[][] = [];
  for (let i = 0; i < items.length; i += size) {
    chunks.push(items.slice(i, i + size));
  }
  return chunks;
}

async function migrateCollection(
  mongoClient: MongoClient,
  firestore: Firestore,
  collectionName: string,
  options: { dryRun: boolean; overwrite: boolean }
): Promise<CollectionReport> {
  const mongoColl = mongoClient.db(MONGO_DB_NAME).collection(collectionName);
  const rawDocs = await mongoColl.find({}).toArray();

  const report: CollectionReport = {
    collection: collectionName,
    mongoCount: rawDocs.length,
    imported: 0,
    skipped: 0,
    overwritten: 0,
    failed: 0,
    firestoreCountAfter: 0,
  };

  if (rawDocs.length === 0) {
    const countSnap = await firestore.collection(collectionName).count().get();
    report.firestoreCountAfter = countSnap.data().count;
    return report;
  }

  const fsColl = firestore.collection(collectionName);

  const prepared = rawDocs.map((rawDoc) => {
    const converted = convertBsonValue(rawDoc) as Record<string, any>;
    const rawId = converted._id !== undefined && converted._id !== null ? String(converted._id) : "";
    const docRef = isValidFirestoreDocId(rawId) ? fsColl.doc(rawId) : fsColl.doc();
    converted._id = docRef.id;
    return { docRef, data: converted };
  });

  const chunks = chunkArray(prepared, BATCH_LIMIT);

  for (const chunk of chunks) {
    const existingSnaps = await firestore.getAll(...chunk.map((item) => item.docRef));
    const toCreate: Array<{ docRef: FirebaseFirestore.DocumentReference; data: Record<string, any> }> = [];
    const toOverwrite: Array<{ docRef: FirebaseFirestore.DocumentReference; data: Record<string, any> }> = [];

    for (let i = 0; i < chunk.length; i++) {
      const item = chunk[i];
      const exists = existingSnaps[i]?.exists ?? false;
      if (exists) {
        if (options.overwrite) {
          toOverwrite.push(item);
        } else {
          report.skipped += 1;
        }
      } else {
        toCreate.push(item);
      }
    }

    if (options.dryRun) {
      report.imported += toCreate.length;
      report.overwritten += toOverwrite.length;
      continue;
    }

    if (toCreate.length > 0) {
      const batch = firestore.batch();
      for (const item of toCreate) {
        batch.create(item.docRef, item.data);
      }
      try {
        await batch.commit();
        report.imported += toCreate.length;
      } catch {
        // Fallback per-document so any single conflict/error does not fail the entire chunk
        for (const item of toCreate) {
          try {
            await item.docRef.create(item.data);
            report.imported += 1;
          } catch (err: any) {
            if (err?.code === 6 || String(err?.message || "").includes("ALREADY_EXISTS")) {
              report.skipped += 1;
            } else {
              report.failed += 1;
              console.error(`Failed creating ${collectionName}/${item.docRef.id}: ${err?.message || "Unknown error"}`);
            }
          }
        }
      }
    }

    if (toOverwrite.length > 0 && options.overwrite) {
      const batch = firestore.batch();
      for (const item of toOverwrite) {
        batch.set(item.docRef, item.data, { merge: false });
      }
      try {
        await batch.commit();
        report.overwritten += toOverwrite.length;
      } catch (err: any) {
        report.failed += toOverwrite.length;
        console.error(`Failed overwriting batch in ${collectionName}: ${err?.message || "Unknown error"}`);
      }
    }
  }

  const finalSnap = await fsColl.count().get();
  report.firestoreCountAfter = finalSnap.data().count;
  return report;
}

async function main() {
  const args = new Set(process.argv.slice(2));
  const dryRun = args.has("--dry-run");
  const overwrite = args.has("--overwrite");

  if (overwrite && !dryRun) {
    const confirmed = await promptOverwriteConfirmation();
    if (!confirmed) {
      console.log("Overwrite not confirmed. Aborting migration.");
      process.exit(1);
    }
  }

  console.log(`Connecting to MongoDB (${MONGO_URI}, database: ${MONGO_DB_NAME})...`);
  const mongoClient = new MongoClient(MONGO_URI, { serverSelectionTimeoutMS: 5000 });
  await mongoClient.connect();

  try {
    console.log(`Initializing Firebase Firestore (project: ${FIREBASE_PROJECT_ID})...`);
    const firestore = initFirebaseFirestore();

    console.log(
      dryRun
        ? "Running in DRY-RUN mode (no documents will be written to Firestore)..."
        : `Starting migration (${overwrite ? "overwrite confirmed" : "safe no-overwrite mode"})...`
    );

    const reports: CollectionReport[] = [];
    for (const collName of TARGET_COLLECTIONS) {
      const report = await migrateCollection(mongoClient, firestore, collName, {
        dryRun,
        overwrite,
      });
      reports.push(report);
    }

    console.log("\n=== Migration Summary ===");
    console.table(reports);

    const totals = reports.reduce(
      (acc, r) => ({
        mongoCount: acc.mongoCount + r.mongoCount,
        imported: acc.imported + r.imported,
        skipped: acc.skipped + r.skipped,
        overwritten: acc.overwritten + r.overwritten,
        failed: acc.failed + r.failed,
        firestoreCountAfter: acc.firestoreCountAfter + r.firestoreCountAfter,
      }),
      { mongoCount: 0, imported: 0, skipped: 0, overwritten: 0, failed: 0, firestoreCountAfter: 0 }
    );

    console.log("Totals:", totals);
    if (totals.failed > 0) {
      process.exitCode = 1;
    }
  } finally {
    await mongoClient.close();
  }
}

main().catch((err) => {
  console.error("Migration failed:", err?.message || err);
  process.exit(1);
});
