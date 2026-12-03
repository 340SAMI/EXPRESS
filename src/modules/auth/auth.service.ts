import bcrypt from "bcrypt";
import jwt, { type SignOptions } from "jsonwebtoken";
import type { QueryResultRow } from "pg";
import config from "../../config";
import { pool } from "../../db";
import type { LoginUserInput, RegisterUserInput, UserRole } from "./type.auth";

interface RegisteredUser extends QueryResultRow {
  id: number;
  name: string;
  email: string;
  role: UserRole;
  created_at: Date;
  updated_at: Date;
}

interface LoginUser extends QueryResultRow {
  id: number;
  name: string;
  email: string;
  password: string;
  role: UserRole;
}

export class DuplicateEmailError extends Error {}
export class InvalidCredentialsError extends Error {}

export const registerUser = async (input: RegisterUserInput) => {
  const existingUser = await pool.query(
    "SELECT 1 FROM users WHERE email = $1",
    [input.email],
  );
  if (existingUser.rowCount) throw new DuplicateEmailError();

  const passwordHash = await bcrypt.hash(input.password, 10);

  try {
    const result = await pool.query<RegisteredUser>(
      `INSERT INTO users (name, email, password, role)
       VALUES ($1, $2, $3, COALESCE($4, 'attendee'))
       RETURNING id, name, email, role, created_at, updated_at`,
      [input.name, input.email, passwordHash, input.role],
    );
    const user = result.rows[0];

    if (!user) throw new Error("User registration returned no row");
    return user;
  } catch (error) {
   
    throw error;
  }
};

export const authenticateUser = async (input: LoginUserInput) => {
  const result = await pool.query<LoginUser>(
    `SELECT id, name, email, password, role
     FROM users
     WHERE email = $1`,
    [input.email],
  );
  const user = result.rows[0];

  if (!user || !(await bcrypt.compare(input.password, user.password))) {
    throw new InvalidCredentialsError();
  }
  const jwtSecret = config.jwt_secret;
  if (!jwtSecret) throw new Error("JWT_SECRET is required");

    const payload = { id: user.id, role: user.role };

    const accessToken = jwt.sign(payload, jwtSecret,
      {
        expiresIn: config.jwt_expires_in as NonNullable<SignOptions["expiresIn"]>,
      },
    );

  return {
    accessToken,
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
    },
  };
};