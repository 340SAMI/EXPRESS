import { Router } from "express";
import { authcontroller } from "./auth.controller";

const router = Router()

router.post("/signup", authcontroller.signUpuser)

export const authRoute = router