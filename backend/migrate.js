import "dotenv/config";
import fs from "node:fs/promises";
import { getDb, closeDatabaseConnection } from "./db.js";

try {
  const schemaUrl = new URL("../database/schema.sql", import.meta.url);
  const schema = await fs.readFile(schemaUrl, "utf8");
  const sql = getDb();

  await sql.unsafe(schema);
  console.log("Esquema do banco de dados aplicado com sucesso.");
} finally {
  await closeDatabaseConnection();
}
