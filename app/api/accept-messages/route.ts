import { dbConnect } from "@/lib/dbConnect";
import UserModel from "@/model/user";
import { acceptMessageSchema } from "@/schemas/acceptMessageSchema";
import { getServerSession, User } from "next-auth";
import { authOptions } from "../auth/[...nextauth]/options";

export async function POST(req: Request) {
   const session = await getServerSession(authOptions);
   const user = session?.user as User;

   if (!session || !session.user) {
      return Response.json({
         success: false,
         message: "Not Authenticated"
      }, { status: 401 });
   }

   try {
      const body = await req.json();
      const parsed = acceptMessageSchema.safeParse({
         acceptingMessages: body?.acceptMessages,
      });

      if (!parsed.success) {
         return Response.json({
            success: false,
            message: "Invalid acceptMessages value"
         }, { status: 400 });
      }

      const { acceptingMessages } = parsed.data;
      await dbConnect();

      const updatedUser = await UserModel.findByIdAndUpdate(
         user._id,
         { isAcceptingMessages: acceptingMessages },
         { new: true }
      );
      if (!updatedUser) {
         return Response.json({
            success: false,
            message: "failed to update user status to accept messages"
         }, { status: 404 });
      }

      return Response.json({
         success: true,
         message: "messages acceptance status updated",
         isAcceptingMessages: acceptingMessages
      }, { status: 200 });
   } catch (error) {
      console.error("failed to update user status to accept messages", error);
      return Response.json({
         success: false,
         message: "Internal server error",
      }, { status: 500 });
   }
}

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
      const foundUser = await UserModel.findById(user._id);
      if (!foundUser) {
         return Response.json({
            success: false,
            message: "user not found"
         }, { status: 404 });
      }

      return Response.json({
         success: true,
         isAcceptingMessages: foundUser.isAcceptingMessages,
         message: "Message setting fetched"
      }, { status: 200 });
   } catch (error) {
      console.error("Error in getting message accepting status", error);
      return Response.json({
         success: false,
         message: "Internal server error"
      }, { status: 500 });
   }
}