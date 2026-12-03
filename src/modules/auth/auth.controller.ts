import type { Request, Response } from "express";
import {
  authenticateUser,
  DuplicateEmailError,
  InvalidCredentialsError,
  registerUser,
} from "./auth.service";

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const sendValidationError = (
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

const signUpuser = async (req: Request, res: Response) => {
  const body = isRecord(req.body) ? req.body : {};
  const name = typeof body.name === "string" ? body.name.trim() : "";
  const email =
    typeof body.email === "string" ? body.email.trim() : "";
  const password = typeof body.password === "string" ? body.password : "";
  const role = body.role;

  if (!name) {
    sendValidationError(res, "name", "Required");
    return;
  }
  if (name.length > 255) {
    sendValidationError(res, "name", "Must be 255 characters or fewer");
    return;
  }
  if (!email) {
    sendValidationError(res, "email", "Required");
    return;
  }
  if (email.length > 255 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    sendValidationError(res, "email", "Must be a valid email address");
    return;
  }
  if (!password.trim()) {
    sendValidationError(res, "password", "Required");
    return;
  }
  if (role !== undefined && role !== "attendee" && role !== "organizer") {
    sendValidationError(res, "role", "Must be either attendee or organizer");
    return;
  }

  try {
    const user = await registerUser({
      name,
      email,
      password,
      role: role ?? "attendee",
    });
       res.status(201).json({
      success: true,
      message: "User registered successfully",
      data: user,
    });
  } catch (error) {
    if (error instanceof DuplicateEmailError) {
      res.status(409).json({
        success: false,
        message: "Email already registered",
      });
      return;
    }

    console.error(error);
    res.status(500).json({ success: false, message: "Internal server error" });
  }
};

const loginUser = async (req: Request, res: Response) => {
  const body = isRecord(req.body) ? req.body : {};
  const email = typeof body.email === "string" ? body.email.trim() : "";
  const password = typeof body.password === "string" ? body.password : "";

  if (!email) {
    sendValidationError(res, "email", "Required");
    return;
  }
  if (email.length > 255 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    sendValidationError(res, "email", "Must be a valid email address");
    return;
  }
  if (!password.trim()) {
    sendValidationError(res, "password", "Required");
    return;
  }

  try {
    const data = await authenticateUser({ email, password });
    res.cookie("token", data.accessToken, {
      httpOnly: true,
      secure: false,
      sameSite: "lax",
    });
    console.log(res.cookie)
    res.status(200).json({
      success: true,
      message: "Login successful",
      data: {
        token: data.accessToken,
        user: data.user,
      },
    });
  } catch (error) {
    if (error instanceof InvalidCredentialsError) {
      res.status(401).json({
        success: false,
        message: "Invalid email or password",
      });
      return;
    }

    console.error(error);
    res.status(500).json({ success: false, message: "Internal server error" });
  }
};

export const authcontroller = { signUpuser, loginUser };