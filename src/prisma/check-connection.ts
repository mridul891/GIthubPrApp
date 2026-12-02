
import { db } from "./db";

async function checkConnection() {
  try {
    console.log("Connecting to Neon...");

    const runtime = await db.connect();

    const plan = db.raw.sql`
      SELECT
        1 AS connected,
        current_database() AS database_name
    `.returnsRow({
      connected: "pg/int4@1",
      database_name: "pg/text@1",
    }).build();

    const result = await runtime.query(plan);

    console.log("Neon connection successful!");
    console.log("Database:", result);
  } catch (error) {
    console.error("Neon connection failed!");
    console.error(error);
    process.exitCode = 1;
  } finally {
    await db.close();
  }
}

await checkConnection();
