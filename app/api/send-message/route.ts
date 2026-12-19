import { dbConnect } from "@/lib/dbConnect";
import UserModel from "@/model/user";
import { getServerSession } from "next-auth";
import { authOptions } from "../auth/[...nextauth]/options"
import {User} from "next-auth"
import { message } from "@/model/user";
import mongoose from "mongoose";


export async function POST(req:Request){
    await dbConnect();
   const [username,content] = await req.json();
   try {
        const user =await UserModel.findOne({username});
        if(!user){
            return Response.json(
                {   
                    success:false,
                    message:"User with this username does not exist"
                },{status:404}
            )
        }
        // is user accepting the messages
        if(!user.isacceptingMessages){
            return Response.json({
         success:false,
         message:"User is not accepting message"
        },{status:403})
        }

        const newMessage = {content,creatdAt:new Date()};
        user.messages.push(newMessage as message);
        await user.save();

        return Response.json({
         success:true,
         message:"message sent"
        },{status:201}
    )

   }catch (error) {
    console.error("An error occured in sending message",error)
    return Response.json({
         success:false,
         message:"Internal server error"
        },{status:500}
    )
}

}