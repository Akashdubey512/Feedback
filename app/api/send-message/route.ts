import { dbConnect } from "@/lib/dbConnect";
import UserModel, { message } from "@/model/user";
import { enforceRateLimit, sendMessageLimiter } from "@/lib/rateLimiter";
import { messageSchema } from "@/schemas/messageSchem";
import { usernameValidation } from "@/schemas/signUpSchema";
import { z } from "zod";

const sendMessageRequestSchema = z.object({
    username: usernameValidation,
    content: messageSchema.shape.content,
});

export async function POST(req: Request) {
    const rateLimitResponse = await enforceRateLimit(req, sendMessageLimiter);
    if (rateLimitResponse) return rateLimitResponse;

    try{
        const body = await req.json();
        const parsed = sendMessageRequestSchema.safeParse({
            username: typeof body?.username === "string" ? body.username.trim() : body?.username,
            content: typeof body?.content === "string" ? body.content.trim() : body?.content,
        });

        if(!parsed.success){
            return Response.json({
                    success: false,
                    message: parsed.error.issues[0]?.message || "Invalid message input",
                },{ status: 400 }
            );
        }

        const { username, content } = parsed.data;
        await dbConnect();
    
        const user =await UserModel.findOne({username });
        if(!user){
            return Response.json({
                    success: false,
                    message: "User with this username does not exist",
                },{ status: 404 }
            );
        }

        if (!user.isAcceptingMessages) {
            return Response.json(
                {
                    success:false,
                    message:"User is not accepting message",
                },
                {status:403}
            );
        }

        const newMessage = {
            content,
            creatdAt: new Date(),
            isRead: false,
            isPinned: false,
        };
        user.messages.push(newMessage as message);
        await user.save();

        return Response.json({
                success:true,
                message:"message sent"
            },{status:201}
        );

   }catch (error) {
        console.error("An error occured in sending message",error);
        return Response.json({
                success:false,
                message:"Internal server error"
            },{status:500}
        );
    }

}