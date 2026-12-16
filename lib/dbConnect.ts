import mongoose from "mongoose";

type ConnectionObject ={
    isConnected?:Number;
}

const connection :ConnectionObject = {};

export const dbConnect = async (): Promise<void> => {

    if(connection.isConnected){
        console.log("Already connected to database");
        return;
    }
    try{
        const db = await mongoose.connect(process.env.MONGODB_URI as string||' ')

        connection.isConnected = db.connections[0].readyState;

        console.log("database connected");

    }catch(error){
        console.error("Error connecting to database:", error);
        process.exit(1);
    }


}