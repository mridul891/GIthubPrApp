
import { Worker } from "bullmq";
import Redis from "ioredis";

import { env } from "../config/env.js";
import { logger } from "../utils/logger.js";
import {
  REVIEW_QUEUE_NAME,
  type ReviewJobData,
} from "../queue/review.queue.js";

const workerRedis = new Redis(env.REDIS_URL, {
  maxRetriesPerRequest: null,
  enableReadyCheck: true,
});

const worker = new Worker<ReviewJobData>(
  REVIEW_QUEUE_NAME,
  async (job) => {
    logger.info(
      {
        jobId: job.id,
        jobName: job.name,
        pullRequestId: job.data.pullRequestId,
        headSha: job.data.headSha,
      },
      "Review job received",
    );

    // Temporary smoke-test processor.
    // Actual GitHub and AI review logic will be implemented later.
    return {
      received: true,
      pullRequestId: job.data.pullRequestId,
    };
  },
  {
    connection: workerRedis,
    concurrency: 3,
  },
);

worker.on("ready", () => {
  logger.info("Review worker is ready.");
});

worker.on("completed", (job, result) => {
  logger.info(
    { jobId: job.id, result },
    "Review job completed",
  );
});

worker.on("failed", (job, error) => {
  logger.error(
    { jobId: job?.id, err: error },
    "Review job failed",
  );
});

worker.on("error", (error) => {
  logger.error({ err: error }, "Worker error");
});

async function shutdown(signal: string) {
  logger.info(`Worker received ${signal}. Shutting down...`);

  try {
    // Stop fetching jobs and wait for active jobs to finish.
    await worker.close();

    // Close the worker's Redis connection.
    if (workerRedis.status !== "end") {
      await workerRedis.quit();
    }

    logger.info("Worker shutdown complete.");
  } catch (error) {
    logger.error({ err: error }, "Worker shutdown failed");
    process.exitCode = 1;
  } finally {
    process.exit(process.exitCode ?? 0);
  }
}

process.on("SIGINT", () => void shutdown("SIGINT"));
process.on("SIGTERM", () => void shutdown("SIGTERM"));
