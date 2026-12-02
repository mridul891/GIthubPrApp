import { Queue } from "bullmq";
import Redis from "ioredis";
import { env } from "../config/env";

export const REVIEW_QUEUE_NAME = "pr-review";

export interface ReviewJobData {
  pullRequestId: string;
  headSha: string;
  webhookEventId: string;
}

const queueRedis = new Redis(env.REDIS_URL, {
  maxRetriesPerRequest: 1,
  enableReadyCheck: true,
  lazyConnect: true,
});

export const reviewQueue = new Queue<ReviewJobData>(REVIEW_QUEUE_NAME, {
  connection: queueRedis,

  defaultJobOptions: {
    attempts: 5,

    backoff: {
      type: "exponential",
      delay: 3000,
    },

    removeOnComplete: {
      count: 1000,
    },

    removeOnFail: {
      count: 5000,
    },
  },
});

export async function connectReviewQueue(): Promise<void> {
  if (queueRedis.status === "wait") {
    await queueRedis.connect();
  }

  await reviewQueue.waitUntilReady();
}

export async function closeReviewQueue(): Promise<void> {
  await reviewQueue.close();

  if (queueRedis.status !== "end") {
    await queueRedis.quit();
  }
}

export async function enqueueReview(data: ReviewJobData): Promise<string> {
  const job = await reviewQueue.add("review-pull-request", data, {
    jobId: `review-${data.pullRequestId}-${data.headSha}`,
  });

  return job.id!;
}
