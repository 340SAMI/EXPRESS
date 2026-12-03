import type { RequestHandler, Response } from "express";
import jwt, { JsonWebTokenError, type JwtPayload } from "jsonwebtoken";
import config from "../config";
import type { UserRole } from "../modules/auth/type.auth";

const isUserRole = (role: unknown): role is UserRole =>
  role === "attendee" || role === "organizer";

const sendUnauthorized = (res: Response) => {
  res.status(401).json({
    success: false,
    message: "Unauthorized",
  });
};

export const authenticate: RequestHandler = (req, res, next) => {
  const authorization = req.headers.authorization;
  const token = authorization
    ? authorization.replace(/^Bearer\s+/i, "").trim()
    : req.cookies?.token;

  if (typeof token !== "string" || !token) {
    sendUnauthorized(res);
    return;
  }
  if (!config.jwt_secret) {
    console.error("JWT_SECRET is required");
    res.status(500).json({
      success: false,
      message: "Internal server error",
    });
    return;
  }

  let decoded: string | JwtPayload;
  try {
    decoded = jwt.verify(token, config.jwt_secret);
  } catch (error) {
    if (error instanceof JsonWebTokenError) {
      sendUnauthorized(res);
      return;
    }
    next(error);
    return;
  }

  if (
    typeof decoded === "string" ||
    typeof decoded.id !== "number" ||
    !isUserRole(decoded.role)
  ) {
    sendUnauthorized(res);
    return;
  }

  req.user = { id: decoded.id, role: decoded.role };
  next();
};
