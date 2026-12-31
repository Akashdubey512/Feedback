import { dbConnect } from "@/lib/dbConnect";
import UserModel from "@/model/user";
import { getServerSession, User } from "next-auth";
import { authOptions } from "../../auth/[...nextauth]/options";
import { isValidObjectId } from "mongoose";

export async function DELETE(
    req: Request,
    { params }: { params: Promise<{ messageid: string }> }
) {
    const { messageid } = await params;
    const session = await getServerSession(authOptions);
    const user = session?.user as User;

    if (!session || !session.user) {
       return Response.json({
          success: false,
          message: "Not Authenticated"
       }, { status: 401 });
    }
    if (!isValidObjectId(messageid)) {
       return Response.json({
            success: false,
            message: "Invalid message id"
         },
         { status: 400 }
       );
    }

    try {
      await dbConnect();
      const updatedResult = await UserModel.updateOne(
         { _id: user._id },
         {
            $pull: {
               messages: { _id: messageid }
            }
         }
      );
      if (updatedResult.modifiedCount === 0) {
         return Response.json({
            success: false,
            message: "Message not found or already deleted"
         },
         { status: 400 });
      }

      return Response.json({
            success: true,
            message: "Message deleted"
         },
         { status: 200 }
       );
    } catch (error) {
      console.error("Error in deleting message", error);
      return Response.json({
         success: false,
         message: "Internal server error"
      },
      { status: 500 });
    }
}