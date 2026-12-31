import { dbConnect } from "@/lib/dbConnect";
import UserModel from "@/model/user";
import { getServerSession, User } from "next-auth";
import { authOptions } from "../auth/[...nextauth]/options";
import mongoose from "mongoose";

export async function GET() {
   const session = await getServerSession(authOptions);
   const user = session?.user as User;

   if (!session || !session.user) {
      return Response.json({
         success: false,
         message: "Not Authenticated"
      }, { status: 401 });
   }

   try {
      await dbConnect();
      const userId = new mongoose.Types.ObjectId(user._id);

      const result = await UserModel.aggregate([
         {
            $match: { _id: userId }
         },
         {
            $unwind: "$messages"
         },
         {
            $sort: { "messages.creatdAt": -1 }
         },
         {
            $group: { _id: "$_id", messages: { $push: "$messages" } }
         }
      ]);

      return Response.json({
         success: true,
         messages: result[0]?.messages ?? []
      }, { status: 200 });
   } catch (error) {
      console.error("An error occured in getting messages", error);
      return Response.json({
         success: false,
         message: "Internal server error"
      }, { status: 500 });
   }
}
