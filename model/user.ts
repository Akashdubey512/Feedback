import mongoose, { Schema, Document } from 'mongoose';

export interface message extends Document{
    content: string;
    creatdAt: Date;
}

const messageSchema: Schema<message> = new Schema({
    content: {
        type:String,
        required: true,
    },
    creatdAt: {
        type: Date,
        required: true,
        default: Date.now,
    },

})

export interface User  extends Document {
    username:string;
    email:string;
    password:string;
    messages: message[];
    isacceptingMessages: boolean;
    verifyCode:string;
    verifyCodeExpiration: Date;
    isVerified: boolean;
}

const userSchema: Schema<User> = new Schema({
    username:{
        type:String,
        required: true,
    },
    email:{
        type:String,
        required: true,
        unique: true,
        match: [/^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/,"Please enter a valid email address"],
    },
    password:{
        type:String,
        required: true,
    },
    messages:[messageSchema],
    isacceptingMessages:{
        type:Boolean,
        required: true,
    },
    verifyCode:{
        type:String,
        required: true,
    },
    verifyCodeExpiration:{
        type:Date,
        required: [true, "Please enter a valid verification code expiration date"]
    },
    isVerified:{
        type:Boolean,
        default: false,
    }
})

const UserModel = (mongoose.models.User as mongoose.Model<User>) ||
(mongoose.model<User>('User', userSchema));

export default UserModel;