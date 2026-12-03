import { Router } from "express";
import { authcontroller } from "./auth.controller";

const router = Router()

router.post("/signup", authcontroller.signUpuser)
router.post("/login", authcontroller.loginUser)

export const authRoute = router