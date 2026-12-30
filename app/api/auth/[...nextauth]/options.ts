import {NextAuthOptions} from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import {dbConnect} from "@/lib/dbConnect";
import UserModel from "@/model/user";
import {
    checkRateLimit,
    getClientIp,
    signInLimiter,
} from "@/lib/rateLimiter";

export const authOptions: NextAuthOptions = {

    providers:[
        CredentialsProvider({
            id:"credentials",
            name:"Credentials",
            credentials:{
                email:{label:"Email", type:"text"},
                password:{label:"Password", type:"password"}
        },
        async authorize(credentials: any, req: any):Promise<any> {
            // Rate limit sign-in by both IP and identifier before DB lookup / bcrypt.compare.
            // Fails closed so a Redis outage cannot reopen credential brute-forcing.
            const ip = getClientIp(req?.headers);
            const normalizedIdentifier =
                credentials?.identifier?.trim().toLowerCase() || "unknown";
            const { allowed, errorMessage } = await checkRateLimit(
                signInLimiter,
                `${ip}:${normalizedIdentifier}`,
                { failClosed: true }
            );
            if (!allowed) {
                throw new Error(
                    errorMessage ?? "Too many login attempts. Try again later."
                );
            }

            await dbConnect();
            try{
                const user = await UserModel.findOne({
                    $or:[
                        {
                            email:credentials.identifier,
                        },
                        {
                            username:credentials.identifier,
                        }
                    ]
                })
                if(!user){
                    throw new Error("No user found with the provided email or username");
                }
                if(!user.isVerified){
                    throw new Error("User is not verified. Please verify your account before logging in.");
                }
                const isPasswordValid = await bcrypt.compare(credentials.password, user.password);
                if(!isPasswordValid){
                    throw new Error("Invalid password");
                }
                return user;
            }catch(err:any){
                throw new Error(err);
            }
        }

        })
    ],
    callbacks:{
        async jwt({token, user}){
            if(user){
                token._id=user._id?.toString();
                token.isVerified=user.isVerified;
                token.isAcceptingMessages=user.isAcceptingMessages;
                token.username=user.username;

            }
            return token;
        },
        async session({session, token}){
            if(token){
                session.user._id=token._id as string;
                session.user.isVerified=token.isVerified as boolean;
                session.user.isAcceptingMessages=token.isAcceptingMessages as boolean;
                session.user.username=token.username as string;
            }
            return session;
        }

    },
    pages:{
        signIn:"/sign-in",
    },
    session:{
        strategy:"jwt"
    },
    secret:process.env.NEXTAUTH_SECRET,

}
