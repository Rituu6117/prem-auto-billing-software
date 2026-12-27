import fs from "node:fs";
import dotenv from "dotenv";
import { cert, getApps, initializeApp } from "firebase-admin/app";
import { Firestore, Timestamp, getFirestore } from "firebase-admin/firestore";

dotenv.config();

const SERVICE_ACCOUNT_PATH =
  process.env.FIREBASE_SERVICE_ACCOUNT_PATH ||
  "C:\\Prem Auto\\firebase-keys\\firebase-service-account.json";

function getFirebaseProjectId(parsedAccount?: Record<string, any>): string {
  const projectId = process.env.FIREBASE_PROJECT_ID || parsedAccount?.project_id;
  if (!projectId) {
    throw new Error("FIREBASE_PROJECT_ID environment variable is not configured.");
  }
  return projectId;
}

const CORE_COLLECTIONS = [
  "inventory",
  "bookings",
  "customers",
  "invoices",
  "users",
  "settings",
] as const;

const BATCH_LIMIT = 400;

let firestoreDb: Firestore | null = null;
let isFirestoreConnected = false;
let settingsApplied = false;
let activeProjectId = process.env.FIREBASE_PROJECT_ID || "";
let initPromise: Promise<Firestore> | null = null;

function normalizeFirestoreValue(value: any): any {
  if (value === null || value === undefined) return value;
  if (value instanceof Timestamp) {
    return value.toDate().toISOString();
  }
  if (value instanceof Date) {
    return value.toISOString();
  }
  if (Array.isArray(value)) {
    return value.map((item) => normalizeFirestoreValue(item));
  }
  if (typeof value === "object") {
    const out: Record<string, any> = {};
    for (const [k, v] of Object.entries(value)) {
      out[k] = normalizeFirestoreValue(v);
    }
    return out;
  }
  return value;
}

function docToClient<T>(
  snap: FirebaseFirestore.DocumentSnapshot<FirebaseFirestore.DocumentData>
): T | null {
  if (!snap.exists) return null;
  const data = normalizeFirestoreValue(snap.data() || {});
  return {
    ...data,
    _id: snap.id,
  } as T;
}

function stripUndefined(obj: Record<string, any>): Record<string, any> {
  const cleaned: Record<string, any> = {};
  for (const [key, val] of Object.entries(obj)) {
    if (val === undefined) continue;
    if (val !== null && typeof val === "object" && !Array.isArray(val) && !(val instanceof Date)) {
      cleaned[key] = stripUndefined(val);
    } else if (Array.isArray(val)) {
      cleaned[key] = val.map((item) =>
        item !== null && typeof item === "object" && !Array.isArray(item) && !(item instanceof Date)
          ? stripUndefined(item)
          : item === undefined
            ? null
            : item
      );
    } else {
      cleaned[key] = val;
    }
  }
  return cleaned;
}

function matchesQuery(doc: Record<string, any>, query: Record<string, any>): boolean {
  for (const [key, queryVal] of Object.entries(query)) {
    const itemVal = doc[key];

    if (queryVal && typeof queryVal === "object" && !Array.isArray(queryVal)) {
      if (queryVal.$regex) {
        try {
          const regex = new RegExp(queryVal.$regex, queryVal.$options || "i");
          if (!regex.test(String(itemVal ?? ""))) return false;
        } catch {
          return false;
        }
      } else if (Array.isArray(queryVal.$in)) {
        if (!queryVal.$in.includes(itemVal)) return false;
      } else if (itemVal !== queryVal) {
        return false;
      }
    } else if (itemVal !== queryVal) {
      return false;
    }
  }
  return true;
}

function parseServiceAccountJson(rawJson: string): Record<string, any> {
  let trimmed = rawJson.trim();
  // Strip accidental outer single/double quotes when copied into env dashboards
  if (
    (trimmed.startsWith("'") && trimmed.endsWith("'")) ||
    (trimmed.startsWith('"') && trimmed.endsWith('"'))
  ) {
    trimmed = trimmed.slice(1, -1).trim();
  }

  let parsed: Record<string, any>;
  try {
    parsed = JSON.parse(trimmed);
  } catch {
    // Retry after escaping raw newlines inside JSON string literals (e.g., pasted private_key blocks)
    try {
      const sanitized = trimmed.replace(/"([^"\\]*(\\.[^"\\]*)*)"/g, (match) =>
        match.replace(/\r?\n/g, "\\n")
      );
      parsed = JSON.parse(sanitized);
    } catch {
      throw new Error(
        "FIREBASE_SERVICE_ACCOUNT_JSON is not valid JSON. Paste the raw JSON object without extra wrapping quotes."
      );
    }
  }

  if (typeof parsed.private_key === "string") {
    parsed.private_key = parsed.private_key.replace(/\\n/g, "\n");
  }

  if (!parsed.client_email || !parsed.private_key) {
    throw new Error("Firebase service account JSON is missing required client_email or private_key.");
  }

  return parsed;
}

function loadFirebaseServiceAccount(): Record<string, any> {
  const inlineJson = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
  if (inlineJson && inlineJson.trim()) {
    return parseServiceAccountJson(inlineJson);
  }

  if (process.env.VERCEL || !fs.existsSync(SERVICE_ACCOUNT_PATH)) {
    throw new Error(
      "Firebase credentials not configured. Set FIREBASE_SERVICE_ACCOUNT_JSON (or FIREBASE_SERVICE_ACCOUNT_PATH locally)."
    );
  }

  const raw = fs.readFileSync(SERVICE_ACCOUNT_PATH, "utf-8");
  return parseServiceAccountJson(raw);
}

export async function initFirestore(): Promise<Firestore> {
  if (firestoreDb && isFirestoreConnected) return firestoreDb;
  if (initPromise) return initPromise;

  initPromise = (async () => {
    try {
      let projectId = process.env.FIREBASE_PROJECT_ID || "";
      if (getApps().length === 0) {
        const serviceAccount = loadFirebaseServiceAccount();
        projectId = getFirebaseProjectId(serviceAccount);
        initializeApp({
          credential: cert(serviceAccount),
          projectId,
        });
      } else if (!projectId) {
        projectId = activeProjectId || getFirebaseProjectId();
      }
      activeProjectId = projectId;

      const instance = getFirestore();
      if (!settingsApplied) {
        instance.settings({ ignoreUndefinedProperties: true });
        settingsApplied = true;
      }

      // Lightweight connectivity verification
      await instance.collection("settings").limit(1).get();

      firestoreDb = instance;
      isFirestoreConnected = true;
      console.log(`✅ Connected to Firebase Firestore [Project: ${activeProjectId}]`);
      return instance;
    } catch (err: any) {
      isFirestoreConnected = false;
      firestoreDb = null;
      console.error(`❌ Failed to connect to Firebase Firestore: ${err?.message || err}`);
      throw err;
    } finally {
      initPromise = null;
    }
  })();

  return initPromise;
}

// Keep initMongo export alias so any legacy callers continue to initialize Firestore
export const initMongo = initFirestore;

export async function seedJsonToMongo(_force: boolean = false) {
  return {
    success: false,
    totalSeeded: 0,
    message: "Runtime database is Firebase Firestore; local JSON/MongoDB sync is disabled.",
  };
}

export async function getDbStatus() {
  const collectionsCount: Record<string, number> = {};
  try {
    const fsDb = await initFirestore();
    for (const name of CORE_COLLECTIONS) {
      try {
        const countSnap = await fsDb.collection(name).count().get();
        collectionsCount[name] = countSnap.data().count;
      } catch {
        collectionsCount[name] = 0;
      }
    }
  } catch {
    // isFirestoreConnected remains false
  }

  const projectId = activeProjectId || process.env.FIREBASE_PROJECT_ID || "";
  return {
    isMongoConnected: isFirestoreConnected,
    isFirestoreConnected,
    mongoUri: projectId ? `firestore://${projectId}` : "firestore://unconfigured",
    databaseName: projectId,
    storageMode: isFirestoreConnected
      ? `Firebase Firestore (${projectId})`
      : "Firebase Firestore Disconnected",
    collections: collectionsCount,
  };
}

initFirestore().catch(() => {});

class FirestoreCollection<T extends { _id?: string; [key: string]: any }> {
  private name: string;

  constructor(name: string) {
    this.name = name;
  }

  private async getCollectionRef() {
    const fsDb = await initFirestore();
    return { fsDb, coll: fsDb.collection(this.name) };
  }

  async find(query: Record<string, any> = {}): Promise<T[]> {
    const { coll } = await this.getCollectionRef();
    const entries = Object.entries(query);

    // Direct document ID lookup when querying solely by _id string
    if (entries.length === 1 && entries[0][0] === "_id" && typeof entries[0][1] === "string") {
      const id = entries[0][1];
      const snap = await coll.doc(id).get();
      if (snap.exists) {
        const doc = docToClient<T>(snap);
        return doc ? [doc] : [];
      }
      const fieldSnap = await coll.where("_id", "==", id).get();
      return fieldSnap.docs.map((d) => docToClient<T>(d)!).filter(Boolean);
    }

    let ref: FirebaseFirestore.Query = coll;
    const inMemoryFilters: Record<string, any> = {};

    for (const [key, val] of entries) {
      if (val && typeof val === "object" && !Array.isArray(val)) {
        inMemoryFilters[key] = val;
      } else if (val !== undefined) {
        ref = ref.where(key, "==", val);
      }
    }

    const snap = await ref.get();
    let results = snap.docs.map((d) => docToClient<T>(d)!).filter(Boolean);

    if (Object.keys(inMemoryFilters).length > 0) {
      results = results.filter((doc) => matchesQuery(doc, inMemoryFilters));
    }

    return results;
  }

  async findOne(query: Record<string, any> = {}): Promise<T | null> {
    const { coll } = await this.getCollectionRef();
    const entries = Object.entries(query);

    if (entries.length === 1 && entries[0][0] === "_id" && typeof entries[0][1] === "string") {
      const id = entries[0][1];
      const snap = await coll.doc(id).get();
      if (snap.exists) {
        return docToClient<T>(snap);
      }
      const fieldSnap = await coll.where("_id", "==", id).limit(1).get();
      if (!fieldSnap.empty) {
        return docToClient<T>(fieldSnap.docs[0]);
      }
      return null;
    }

    const hasInMemoryOperators = entries.some(
      ([, val]) => val && typeof val === "object" && !Array.isArray(val)
    );

    if (!hasInMemoryOperators) {
      let ref: FirebaseFirestore.Query = coll;
      for (const [key, val] of entries) {
        if (val !== undefined) {
          ref = ref.where(key, "==", val);
        }
      }
      const snap = await ref.limit(1).get();
      if (snap.empty) return null;
      return docToClient<T>(snap.docs[0]);
    }

    const matches = await this.find(query);
    return matches[0] || null;
  }

  async insertOne(doc: Omit<T, "_id"> & { _id?: string }): Promise<T> {
    const { coll } = await this.getCollectionRef();
    const customId = doc._id && String(doc._id).trim() ? String(doc._id).trim() : "";
    const docRef = customId ? coll.doc(customId) : coll.doc();

    const now = new Date().toISOString();
    const newDoc = stripUndefined({
      ...doc,
      _id: docRef.id,
      createdAt: doc.createdAt || now,
      updatedAt: doc.updatedAt || now,
    }) as T;

    await docRef.set(newDoc);
    return newDoc;
  }

  async insertMany(docs: Array<Omit<T, "_id"> & { _id?: string }>): Promise<T[]> {
    if (docs.length === 0) return [];
    const { fsDb, coll } = await this.getCollectionRef();
    const now = new Date().toISOString();

    const prepared = docs.map((doc) => {
      const customId = doc._id && String(doc._id).trim() ? String(doc._id).trim() : "";
      const docRef = customId ? coll.doc(customId) : coll.doc();
      const newDoc = stripUndefined({
        ...doc,
        _id: docRef.id,
        createdAt: doc.createdAt || now,
        updatedAt: doc.updatedAt || now,
      }) as T;
      return { docRef, newDoc };
    });

    for (let i = 0; i < prepared.length; i += BATCH_LIMIT) {
      const chunk = prepared.slice(i, i + BATCH_LIMIT);
      const batch = fsDb.batch();
      for (const item of chunk) {
        batch.set(item.docRef, item.newDoc);
      }
      await batch.commit();
    }

    return prepared.map((p) => p.newDoc);
  }

  async updateOne(
    query: Record<string, any>,
    update: Record<string, any>
  ): Promise<{ matchedCount: number; modifiedCount: number }> {
    const existing = await this.findOne(query);
    if (!existing || !existing._id) {
      return { matchedCount: 0, modifiedCount: 0 };
    }

    const { coll } = await this.getCollectionRef();
    const rawUpdates = update.$set ? { ...update.$set } : { ...update };
    delete rawUpdates._id;

    const cleanUpdates = stripUndefined({
      ...rawUpdates,
      updatedAt: new Date().toISOString(),
    });

    await coll.doc(existing._id).update(cleanUpdates);
    return { matchedCount: 1, modifiedCount: 1 };
  }

  async deleteOne(query: Record<string, any>): Promise<{ deletedCount: number }> {
    const existing = await this.findOne(query);
    if (!existing || !existing._id) {
      return { deletedCount: 0 };
    }

    const { coll } = await this.getCollectionRef();
    await coll.doc(existing._id).delete();
    return { deletedCount: 1 };
  }

  async deleteMany(query: Record<string, any>): Promise<{ deletedCount: number }> {
    const docs = await this.find(query);
    if (docs.length === 0) {
      return { deletedCount: 0 };
    }

    const { fsDb, coll } = await this.getCollectionRef();
    for (let i = 0; i < docs.length; i += BATCH_LIMIT) {
      const chunk = docs.slice(i, i + BATCH_LIMIT);
      const batch = fsDb.batch();
      for (const doc of chunk) {
        if (doc._id) {
          batch.delete(coll.doc(doc._id));
        }
      }
      await batch.commit();
    }

    return { deletedCount: docs.length };
  }

  async countDocuments(query: Record<string, any> = {}): Promise<number> {
    const { coll } = await this.getCollectionRef();
    if (Object.keys(query).length === 0) {
      const countSnap = await coll.count().get();
      return countSnap.data().count;
    }
    const docs = await this.find(query);
    return docs.length;
  }
}

export const db = {
  users: new FirestoreCollection("users"),
  customers: new FirestoreCollection("customers"),
  inventory: new FirestoreCollection("inventory"),
  services: new FirestoreCollection("services"),
  invoices: new FirestoreCollection("invoices"),
  bookings: new FirestoreCollection("bookings"),
  settings: new FirestoreCollection("settings"),

  getBackupData: async () => {
    const backup: Record<string, any> = {};
    for (const collName of CORE_COLLECTIONS) {
      backup[collName] = await (db as any)[collName].find({});
    }
    return backup;
  },

  restoreBackupData: async (backup: Record<string, any[]>) => {
    await initFirestore();
    for (const key of Object.keys(backup)) {
      const coll = (db as any)[key];
      if (coll && typeof coll.deleteMany === "function") {
        await coll.deleteMany({});
        if (Array.isArray(backup[key]) && backup[key].length > 0) {
          await coll.insertMany(backup[key]);
        }
      }
    }
  },
};
