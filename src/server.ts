import "dotenv/config";
import app from "./app";
import config from "./config";
import { initDB } from "./db";

const main = async () => {
    await initDB()
    app.listen(config.port, ()=>{
        console.log(`the server is running on ${config.port}`)
    }

    )
}

main()