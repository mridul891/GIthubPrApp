import { app } from "./app.js";
import { env } from "./config/env.js";
import { connectRedis, closeRedis } from "./config/redis.js";
import { db } from "./prisma/db.js";
import { closeReviewQueue, connectReviewQueue } from "./queue/review.queue.js";
import { logger } from "./utils/logger.js";

let server: ReturnType<typeof app.listen> | undefined;
let isShuttingDown = false;

async function shutdown(signal: string): Promise<void> {
  if (isShuttingDown) return;

  isShuttingDown = true;

  logger.info(`Received ${signal}. Shutting down gracefully...`);

  if (server) {
    server.close(async (error) => {
      if (error) {
        logger.error({ err: error }, "Error closing HTTP server");
      }

      try {
        await db.close();
        await closeReviewQueue();
        logger.info("Review queue closed.");
        await closeRedis();
        logger.info("Database connection closed.");
      } catch (dbError) {
        logger.error({ err: dbError }, "Error closing database connection");
        process.exitCode = 1;
      }

      logger.info("Shutdown complete.");
    });
  } else {
    try {
      await db.close();
      await closeReviewQueue();
      logger.info("Review queue closed.");
      await closeRedis();
    } catch (error) {
      logger.error({ err: error }, "Error closing database connection");
      process.exitCode = 1;
    }
  }
}

async function startServer(): Promise<void> {
  try {
    // Establish database connection before accepting requests.
    await db.connect();

    logger.info("Database connected successfully.");
    await connectRedis(); // Ensure Redis is connected before starting the server.

    await connectReviewQueue();

    logger.info("Review queue connected.");
    server = app.listen(env.PORT, () => {
      logger.info(`PR Sentinel API running on port ${env.PORT}`);
    });
  } catch (error) {
    logger.error({ err: error }, "Failed to start PR Sentinel API");

    try {
      await db.close();
    } catch (closeError) {
      logger.error({ err: closeError }, "Database cleanup failed");
    }

    process.exitCode = 1;
  }
}

process.on("SIGTERM", () => void shutdown("SIGTERM"));
process.on("SIGINT", () => void shutdown("SIGINT"));

void startServer();
