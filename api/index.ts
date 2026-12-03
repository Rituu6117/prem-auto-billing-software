import type { IncomingMessage, ServerResponse } from "node:http";
import { createApiApp } from "../server/app";
import { initFirestore } from "../server/database/dbClient";

const app = createApiApp();

export default async function handler(req: IncomingMessage, res: ServerResponse) {
  await initFirestore();
  return app(req as any, res as any);
}
