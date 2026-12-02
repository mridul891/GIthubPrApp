import type { ErrorRequestHandler } from "express";

import { logger } from "../utils/logger";

export const errorMiddleware: ErrorRequestHandler = (
  error,
  _req,
  res,
  _next,
) => {
  logger.error({ err: error }, "Request failed");

  const statusCode = typeof error.status === "number" ? error.status : 500;

  const message = statusCode >= 500 ? "Internal server error" : error.message;

  res.status(statusCode).json({
    success: false,
    error: {
      message,
    },
  });
};
