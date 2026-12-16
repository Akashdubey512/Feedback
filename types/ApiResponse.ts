import {message} from "@/model/user";  

export interface ApiResponse{
    success:boolean;
    message:string;
    data?:any;
    isAcceptingMessages?:boolean;
    messages?:message[];
}

