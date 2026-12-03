 import express,{ type Application, type Request, type Response }  from "express"
 import cookieParser from "cookie-parser";
import { authRoute } from "./modules/auth/auth.route";
 
 const app : Application= express()

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

app.use('/api/v1/auth',authRoute)

app.get('/', (req : Request, res: Response) => {

    res.status(200).json({
        success : true,
        message : "this is the root",
    })
})


export default app