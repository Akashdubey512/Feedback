import { z } from "zod";

export const forgotPasswordSchema = z.object({
    email: z.string().email({ message: "Please enter a valid email address" }),
});

export const resetPasswordSchema = z.object({
    token: z.string().min(1, { message: "Reset token is required" }),
    password: z.string().min(6, { message: "Password must be at least 6 characters long" }),
});
