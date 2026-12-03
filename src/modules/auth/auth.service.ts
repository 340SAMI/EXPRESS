import bcrypt from "bcrypt";
import type { QueryResultRow } from "pg";
import { pool } from "../../db";
import type { RegisterUserInput, UserRole } from "./type.auth";

interface RegisteredUser extends QueryResultRow {
  id: number;
  name: string;
  email: string;
  role: UserRole;
  created_at: Date;
  updated_at: Date;
}

export class DuplicateEmailError extends Error {}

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