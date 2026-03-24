import dotenv from "dotenv";
import connectDB from "./db/index.js";
import { app } from "./app.js";
dotenv.config({ path: "./env"})



connectDB()
.then(()=>{
     app.listen(process.env.PORT || 8000,()=>{
        console.log(`server is running at port ${process.env.PORT}`);
    })
}).catch(err=>{
        console.log(`Mongodbconnection failed`,err); 
})







// import {DB_NAME} from "./constants.js"
// const app=express();


// ;(async()=>{
//   try {
//    const res=await mongoose.connect(`${process.env.MONGO_DB_URI}/${DB_NAME}`)
//    app.on("error",(error)=>{
//     console.log("Error",error);
    
//    });
//    app.listen(process.env.PORT,()=>{
//     console.log(`App is listen on port  ${process.env.PORT}`);
    
//    })
    
//   } catch (error) { 
//     console.log("Error",error);
//   }

// })();