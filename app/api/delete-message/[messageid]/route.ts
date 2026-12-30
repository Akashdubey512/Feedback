import { dbConnect } from "@/lib/dbConnect";
import UserModel from "@/model/user";
import { getServerSession } from "next-auth";
import { authOptions } from "../../auth/[...nextauth]/options"
import {User} from "next-auth"
import mongoose, { isValidObjectId } from "mongoose";



export async function DELETE(req:Request,{params}:{params:{messageid:string}}){
    const messageid=params.messageid
    const session= await getServerSession(authOptions)
    const user :User = session?.user as User;
    const userId = new mongoose.Types.ObjectId(user._id);
    
       if(!session||!session.user){
          return Response.json({
             success:false,
             message:"Not Authenticated"
          },{status:401})
       }
    if(!isValidObjectId(messageid)){
       return Response.json({
            success:false,
            message:"Invalid message id"}
         ,
         {status:400}
       )
    }
    await dbConnect();
    try {
     const updatedResult  =  await UserModel.updateOne(
         {_id:user._id},
         {$pull:{
            messages:{_id:messageid}
         }}
      )
      if(updatedResult.modifiedCount==0){
         return Response.json({
            success:false,
            message:"Message not found or already delated"
         },
         {status:400})
      }
      
      return Response.json({
            success:true,
            message:"Message delated"}
         ,
         {status:200}
       )
    } catch (error) {
      console.error("Error in deleting message",error)
         return Response.json({
            success:true,
            message:"Internal server error"}
         ,
         {status:500}
       )
    }
}