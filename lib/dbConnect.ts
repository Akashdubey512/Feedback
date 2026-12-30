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
    const mongoUri = process.env.MONGODB_URI;
    if (!mongoUri) {
        throw new Error("Missing MONGODB_URI environment variable");
    }

    try{
        const db = await mongoose.connect(mongoUri)

        connection.isConnected = db.connections[0].readyState;

        console.log("database connected");

    }catch(error){
        console.error("Error connecting to database:", error);
        throw error;
    }


}