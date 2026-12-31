import { getServerSession, User } from "next-auth";
import { dbConnect } from "@/lib/dbConnect";
import UserModel from "@/model/user";
import { authOptions } from "../auth/[...nextauth]/options";

export async function PATCH() {
    const session = await getServerSession(authOptions);
    const user = session?.user as User;

    if (!session || !session.user) {
        return Response.json(
            { success: false, message: "Not Authenticated" },
            { status: 401 }
        );
    }

    try {
        await dbConnect();
        await UserModel.updateOne(
            { _id: user._id },
            { $set: { "messages.$[].isRead": true } }
        );

        return Response.json(
            { success: true, message: "All messages marked as read" },
            { status: 200 }
        );
    } catch (error) {
        console.error("Error marking messages read", error);
        return Response.json(
            { success: false, message: "Internal server error" },
            { status: 500 }
        );
    }
}
