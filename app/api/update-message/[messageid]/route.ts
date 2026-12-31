import { isValidObjectId } from "mongoose";
import { getServerSession, User } from "next-auth";
import { z } from "zod";
import { dbConnect } from "@/lib/dbConnect";
import UserModel from "@/model/user";
import { authOptions } from "../../auth/[...nextauth]/options";

const updateMessageSchema = z
    .object({
        isRead: z.boolean().optional(),
        isPinned: z.boolean().optional(),
    })
    .refine((data) => data.isRead !== undefined || data.isPinned !== undefined, {
        message: "Nothing to update",
    });

export async function PATCH(
    req: Request,
    { params }: { params: Promise<{ messageid: string }> }
) {
    const { messageid } = await params;
    const session = await getServerSession(authOptions);
    const user = session?.user as User;

    if (!session || !session.user) {
        return Response.json(
            { success: false, message: "Not Authenticated" },
            { status: 401 }
        );
    }

    if (!isValidObjectId(messageid)) {
        return Response.json(
            { success: false, message: "Invalid message id" },
            { status: 400 }
        );
    }

    try {
        const body = await req.json();
        const parsed = updateMessageSchema.safeParse(body);
        if (!parsed.success) {
            return Response.json(
                {
                    success: false,
                    message: parsed.error.issues[0]?.message || "Invalid update payload",
                },
                { status: 400 }
            );
        }

        const updates: Record<string, boolean> = {};
        if (parsed.data.isRead !== undefined) {
            updates["messages.$.isRead"] = parsed.data.isRead;
        }
        if (parsed.data.isPinned !== undefined) {
            updates["messages.$.isPinned"] = parsed.data.isPinned;
        }

        await dbConnect();
        const result = await UserModel.updateOne(
            { _id: user._id, "messages._id": messageid },
            { $set: updates }
        );

        if (result.matchedCount === 0) {
            return Response.json(
                { success: false, message: "Message not found" },
                { status: 404 }
            );
        }

        return Response.json(
            { success: true, message: "Message updated" },
            { status: 200 }
        );
    } catch (error) {
        console.error("Error updating message", error);
        return Response.json(
            { success: false, message: "Internal server error" },
            { status: 500 }
        );
    }
}
