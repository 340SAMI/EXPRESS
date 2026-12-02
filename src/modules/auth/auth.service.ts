import { pool } from "../../db";
import { RegisterUserInput } from "./type.auth";

const signUpuserIntoapp = async (payload : RegisterUserInput) => {
    const {name, email, password, role} = payload

    const user = await pool.query(
        `INSERT INTO users (name)`
    )
}