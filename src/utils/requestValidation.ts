import type { Response } from "express";

export const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

export const sendValidationError = (
  res: Response,
  field: string,
  message: string,
) => {
  res.status(400).json({
    success: false,
    message: "Validation Error",
    errors: [{ field, message }],
  });
};
