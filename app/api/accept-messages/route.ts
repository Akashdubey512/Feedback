import { dbConnect } from "@/lib/dbConnect";
import UserModel from "@/model/user";
import { getServerSession } from "next-auth";
import { authOptions } from "../auth/[...nextauth]/options"
import {User} from "next-auth"

export async function POST(req:Request){
await dbConnect();
   const session= await getServerSession(authOptions)
   const user :User = session?.user as User;
   
   if(!session||!session.user){
      return Response.json({
         success:false,
         message:"Not Authenticated"
      },{status:401})
   }

   const userId = user._id;
   const {acceptMessages} = await req.json();
try{

   const updatedUser = await UserModel.findByIdAndUpdate(
      userId,
      {isAcceptingMessages:acceptMessages},
      {new:true}
   )
   if(!updatedUser){
      return Response.json({
         success:false,
         message:"failed to update user status to accept messages"
      },{status:401})
   }
   return Response.json({
         success:true,
         message:"messages acceptance status updated",
         isAcceptingMessages:acceptMessages
      },{status:200})
}catch(error){
   console.error("failed to update user status to accept messages")
   return Response.json({
         success:false,
         message:"Internal server error",
      },{status:500})
}
}

export async function GET(req:Request){
   await dbConnect();
   const session= await getServerSession(authOptions)
   const user :User = session?.user as User;
   
   if(!session||!session.user){
      return Response.json({
         success:false,
         message:"Not Authenticated"
      },{status:401})
   }

   try {
      const userId = user._id;
   
      const foundUser = await UserModel.findById(userId);
      if(!foundUser){
         return Response.json({
            success:false,
            message:"user not found"
         },{status:404})
   
      }
      return Response.json({
            success:true,
            isAcceptingMessages:foundUser.isAcceptingMessages,
            message:"Message setting fetched"
         },{status:200})

   } catch (error) {
      console.error("Error in getting message accepting status")
   return Response.json({
         success:false,
         message:"Internal server error"
      },{status:500})
   }
}