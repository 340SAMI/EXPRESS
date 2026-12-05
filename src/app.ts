 import express,{ type Application, type Request, type Response }  from "express"
 import cookieParser from "cookie-parser";
import { authRoute } from "./modules/auth/auth.route";
 import { eventsRoute } from "./modules/events/events.route";
 import { bookingsRoute } from "./modules/bookings/bookings.route";
 
 const app : Application= express()

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

app.use('/api/v1/auth',authRoute)
app.use("/api/v1/events", eventsRoute);
app.use("/api/v1/bookings", bookingsRoute);

app.get('/', (req : Request, res: Response) => {

    res.status(200).json({
        success : true,
        message : "this is the root",
    })
})


export default app