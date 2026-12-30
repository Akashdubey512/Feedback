import {dbConnect} from "@/lib/dbConnect";
import UserModel from "@/model/user";
import { sendVerificationEmail } from "@/helpers/sendVerificationEmail";
import bcrypt from "bcryptjs";
import { enforceRateLimit, signUpLimiter } from "@/lib/rateLimiter";


export async function POST(request: Request): Promise<Response> {

    // Rate limit by client IP before DB queries and Resend email sends.
    const rateLimitResponse = await enforceRateLimit(request, signUpLimiter);
    if (rateLimitResponse) return rateLimitResponse;

    await dbConnect();

    try{
        const {username, email, password} = await request.json();
           const existingUserVerifiedByUsername= await UserModel.findOne({
                username:username,
                isVerified:true
            });
            if(existingUserVerifiedByUsername){
                return Response.json(
                    {
                        success:false,
                        message:"Usernsme already exists"
                    },{status:400}
                )
            }
            const existingUserByEmail = await UserModel.findOne({email});
            const verifyCode = Math.floor(100000+Math.random()*900000).toString();

            if(existingUserByEmail){

                if(existingUserByEmail.isVerified){
                     return Response.json(
                    {
                        success:false,
                        message:"User already exist with this email"
                    },{status:400}
                );
                }
                else{
                const hashedPassword = await bcrypt.hash(password, 10);
                    existingUserByEmail.password=hashedPassword,
                    existingUserByEmail.verifyCode=verifyCode,
                    existingUserByEmail.verifyCodeExpiration=new 
                    Date(Date.now()+3600000)
                    await existingUserByEmail.save();
                }

            }else{
                const hashedPassword = await bcrypt.hash(password, 10);
                const expiryDate = new Date();
                expiryDate.setHours(expiryDate.getHours() + 1); // Set expiration time to 1 hour from now

             const newUser = new UserModel({
                    username,
                    email,
                    password:hashedPassword,
                    messages: [],
                    isAcceptingMessages: true,
                    verifyCode,
                    verifyCodeExpiration: expiryDate,
                    isVerified:false,
              })
              await newUser.save();

            }
            //send verification code
            const emailResponse = await sendVerificationEmail(
                email,
                username,
                verifyCode
            )
            if(!emailResponse.success){
                return Response.json(
                    {
                        success:false,
                        message:emailResponse.message
                    },{status:500}
                );
            }

             return Response.json(
                    {
                        success:true,
                        message:"User Registered Successfully. Please Verify your email"
                    },{status:201}
                );

    }catch(error){
        console.error("Error in regestering user")
        return Response.json(
            {
                success:false,
                message:"Error in regestering user"
            },
            {
                status:500
            }
        )
    }
}