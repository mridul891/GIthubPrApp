import Redis from "ioredis";
import { env } from "./env";
import { logger } from "../utils/logger";

export const redis = new Redis(env.REDIS_URL, {
  maxRetriesPerRequest: null, // bull mq require this
  enableReadyCheck: true,
  lazyConnect: true, // means importing this module does not immediately open a network connection.
});

redis.on("error", (error) => {
  logger.error({ err: error }, "Redis connection error:");
});

redis.on("connect", () => {
  logger.info("Redis connection established");
});

redis.on("ready", () => {
  logger.info("Redis is ready to accept commands");
});

export async function connectRedis(): Promise<void> {
  try {
    if (redis.status === "wait") {
      await redis.connect();
    }
    const response = await redis.ping();

    if (response !== "PONG") {
      throw new Error("Redis Health Check Failed: " + response);
    }
    logger.info("Connected to Redis successfully and health check passed");
  } catch (error) {
    logger.error({ err: error }, "Failed to connect to Redis:");
    process.exit(1);
  }
}

export async function closeRedis(): Promise<void> {
  if (redis.status !== "end") {
    await redis.quit();
  }

  logger.info("Redis connection closed");
}
