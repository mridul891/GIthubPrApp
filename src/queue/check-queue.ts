
import { QueueEvents } from "bullmq";
import Redis from "ioredis";

import { env } from "../config/env.js";
import {
  closeReviewQueue,
  connectReviewQueue,
  enqueueReview,
  reviewQueue,
} from "./review.queue.js";

const queueEventsRedis = new Redis(env.REDIS_URL, {
  maxRetriesPerRequest: null,
});

const queueEvents = new QueueEvents(
  "pr-review",
  {
    connection: queueEventsRedis,
  },
);

async function main() {
  try {
    await connectReviewQueue();
    await queueEvents.waitUntilReady();

    const testData = {
      pullRequestId: "test-pr-001",
      headSha: `test-${Date.now()}`,
      webhookEventId: `test-delivery-${Date.now()}`,
    };

    console.log("Enqueuing test review job...");

    const jobId = await enqueueReview(testData);
    console.log("Job ID:", jobId);

    const job = await reviewQueue.getJob(jobId);

    if (!job) {
      throw new Error("Job was not persisted in Redis");
    }

    console.log("Waiting for worker to complete the job...");

    const result = await job.waitUntilFinished(
      queueEvents,
      30_000,
    );

    console.log("Worker result:", result);

    const finalState = await job.getState();
    console.log("Final job state:", finalState);

    if (finalState !== "completed") {
      throw new Error(`Unexpected job state: ${finalState}`);
    }

    // Safe now: the worker no longer holds the job lock.
    await job.remove();

    console.log("Test job removed successfully.");
  } catch (error) {
    console.error("Queue integration test failed:", error);
    process.exitCode = 1;
  } finally {
    await queueEvents.close();
    await queueEventsRedis.quit();
    await closeReviewQueue();
  }
}

await main();
