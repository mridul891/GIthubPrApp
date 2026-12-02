import express from "express";
import helmet from "helmet";
import cors from "cors";
import pinoHttp from "pino-http";

import { logger } from "./utils/logger";
import { errorMiddleware } from "./middleware/error.middleware";

const app = express();

app.use(helmet());
app.use(cors());

app.use(
  pinoHttp({
    logger,
  }),
);

app.use(express.json({ limit: "1mb" }));

app.get("/health", (_req, res) => {
  res.status(200).json({
    success: true,
    message: "PR Sentinel API is running",
    timestamp: new Date().toISOString(),
  });
});

app.use(errorMiddleware);

export { app };