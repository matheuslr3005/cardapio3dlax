// Cria as tabelas no banco de DATABASE_URL. Uso: npm run banco
import { readFile } from "node:fs/promises";
import { neon } from "@neondatabase/serverless";

const sql = neon(process.env.DATABASE_URL);
const esquema = await readFile(new URL("../banco/esquema.sql", import.meta.url), "utf8");
const comandos = esquema
  .replace(/--.*$/gm, "")
  .split(";")
  .map((c) => c.trim())
  .filter(Boolean);
for (const comando of comandos) await sql.query(comando);
console.log(`Banco pronto (${comandos.length} comandos).`);
