
      import { createRequire } from 'module';
      const require = createRequire(import.meta.url);
    
"use strict";
var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));

// src/server.ts
var import_config2 = require("dotenv/config");

// src/app.ts
var import_express2 = __toESM(require("express"), 1);

// src/modules/auth/auth.route.ts
var import_express = require("express");

// src/modules/auth/auth.service.ts
var import_bcrypt = __toESM(require("bcrypt"), 1);

// src/db/index.ts
var import_pg = require("pg");

// src/config/index.ts
var import_dotenv = __toESM(require("dotenv"), 1);
var import_path = __toESM(require("path"), 1);
import_dotenv.default.config(
  {
    path: import_path.default.join(process.cwd(), ".env")
  }
);
var config = {
  port: process.env.PORT,
  connection_string: process.env.DATABASE_URL
};
var config_default = config;

// src/db/index.ts
var pool = new import_pg.Pool(
  {
    connectionString: config_default.connection_string
  }
);
var initDB = async () => {
  try {
    await pool.query(
      `CREATE TABLE IF NOT EXISTS users(
            id SERIAL PRIMARY KEY,
            name VARCHAR(255),
            email VARCHAR(255) UNIQUE NOT NULL,
            password VARCHAR(255) NOT NULL,
            role VARCHAR(20) NOT NULL DEFAULT 'attendee' CHECK (role IN ('attendee', 'organizer')),
            created_at TIMESTAMP DEFAULT NOW(),
            updated_at TIMESTAMP DEFAULT NOW()

            )
            `
    );
  } catch (error) {
    console.error(error);
    throw error;
  }
};

// src/modules/auth/auth.service.ts
var DuplicateEmailError = class extends Error {
};
var registerUser = async (input) => {
  const passwordHash = await import_bcrypt.default.hash(input.password, 10);
  try {
    const result = await pool.query(
      `INSERT INTO users (name, email, password, role)
       VALUES ($1, $2, $3, COALESCE($4, 'attendee'))
       RETURNING id, name, email, role, created_at, updated_at`,
      [input.name, input.email, passwordHash, input.role]
    );
    const user = result.rows[0];
    if (!user) throw new Error("User registration returned no row");
    return user;
  } catch (error) {
    if (error instanceof Error && "constraint" in error && error.constraint === "users_email_key") {
      throw new DuplicateEmailError();
    }
    throw error;
  }
};

// src/modules/auth/auth.controller.ts
var isRecord = (value) => typeof value === "object" && value !== null && !Array.isArray(value);
var sendValidationError = (res, field, message) => {
  res.status(400).json({
    success: false,
    message: "Validation Error",
    errors: [{ field, message }]
  });
};
var signUpuser = async (req, res) => {
  const body = isRecord(req.body) ? req.body : {};
  const name = typeof body.name === "string" ? body.name.trim() : "";
  const email = typeof body.email === "string" ? body.email.trim() : "";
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
  if (role !== void 0 && role !== "attendee" && role !== "organizer") {
    sendValidationError(res, "role", "Must be either attendee or organizer");
    return;
  }
  try {
    const user = await registerUser({
      name,
      email,
      password,
      role: role ?? "attendee"
    });
    res.status(201).json({
      success: true,
      message: "User registered successfully",
      data: user
    });
  } catch (error) {
    if (error instanceof DuplicateEmailError) {
      res.status(409).json({
        success: false,
        message: "Email already registered"
      });
      return;
    }
    console.error(error);
    res.status(500).json({ success: false, message: "Internal server error" });
  }
};
var authcontroller = { signUpuser };

// src/modules/auth/auth.route.ts
var router = (0, import_express.Router)();
router.post("/signup", authcontroller.signUpuser);
var authRoute = router;

// src/app.ts
var app = (0, import_express2.default)();
app.use(import_express2.default.json());
app.use(import_express2.default.urlencoded({ extended: true }));
app.use("/api/v1/auth", authRoute);
app.get("/", (req, res) => {
  res.status(200).json({
    success: true,
    message: "this is the root"
  });
});
var app_default = app;

// src/server.ts
var main = async () => {
  await initDB();
  app_default.listen(
    config_default.port,
    () => {
      console.log(`the server is running on ${config_default.port}`);
    }
  );
};
main();
//# sourceMappingURL=server.cjs.map