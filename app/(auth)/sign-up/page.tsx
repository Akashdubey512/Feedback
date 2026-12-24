'use client'
import { zodResolver } from "@hookform/resolvers/zod"
import { Field } from "@/components/ui/field"
import { FieldGroup, FieldLabel,FieldError, FieldDescription} from "@/components/ui/field"
import { Controller,useForm } from "react-hook-form"
import { Input } from "@/components/ui/input"
import * as z from "zod"
import { useEffect, useState } from "react"
import { useDebounceValue } from 'usehooks-ts'
import { toast } from "@/components/ui/toast"
import { useRouter } from "next/navigation"
import { signUpSchema } from "@/schemas/signUpSchema"
import axios,{AxiosError} from 'axios'
import { ApiResponse } from "@/types/ApiResponse"
import { Loader2 } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";


const page = () =>{
  const [username,setUsername] = useState('')
  const [usernameMessage,setUsernameMessage]=useState('')
  const [isCheckingUsername,setIsCheckingUsername] = useState(false)
  const [isSubmitting,setIsSubmitting] = useState(false)
  const [debouncedUsername] = useDebounceValue(username,400)
  const router = useRouter();
  const form =useForm<z.infer<typeof signUpSchema>>({
    resolver:zodResolver(signUpSchema),
    defaultValues:{
      username:'',
      email:'',
      password:''
    }
  })

  useEffect(()=>{
    const checkUsernameUniqueness= async () =>{
      if(debouncedUsername){
        setIsCheckingUsername(true)
        setUsernameMessage('')
        try {
          const response = await axios.get(`/api/check-username-unique?username=${debouncedUsername}`)
          setUsernameMessage(response.data.message)
        } catch (error) {
          const axiosError = error as AxiosError<ApiResponse>;
          setUsernameMessage(
            axiosError.response?.data.message??"Error checking username"
          )
        }finally{
          setIsCheckingUsername(false)
        }
      }
    }
    checkUsernameUniqueness()
  },[debouncedUsername])

  const onSubmit = async(data:z.infer<typeof signUpSchema>)=>{
    setIsSubmitting(true)
    try {
     const response =  await axios.post<ApiResponse>('/api/sign-up',data)
     toast.add({
      title:'Success',
      description:response.data.message,
      type:"success"
     })
     router.replace(`/verify/${username}`)
     setIsSubmitting(false)
    } catch (error) {
      console.error("Error in signup of user",error)
      const axiosError = error as AxiosError<ApiResponse>;
      let errorMessage = axiosError.response?.data.message
      toast.add({
        title:"SignUp failed",
        description: errorMessage,
        type:"error"
      })
      setIsSubmitting(false)
    }
  }

return (
  <div className="flex min-h-screen items-center justify-center bg-gray-800 px-4 py-8">
    <div className="w-full max-w-md space-y-8 rounded-lg bg-white p-8 shadow-md">

      {/* Header */}
      <div className="text-center">
        <h1 className="mb-6 text-4xl font-extrabold tracking-tight lg:text-5xl">
          Join True Feedback
        </h1>
        <p className="mb-4 text-gray-600">
          Sign up to start your anonymous adventure
        </p>
      </div>

      <form
        onSubmit={form.handleSubmit(onSubmit)}
        className="space-y-6"
      >
        <FieldGroup>

          {/* Username */}
          <Controller
            name="username"
            control={form.control}
            render={({ field, fieldState }) => (
              <Field data-invalid={fieldState.invalid}>
                <FieldLabel htmlFor="username">
                  Username
                </FieldLabel>

                <Input
                  {...field}
                  id="username"
                  aria-invalid={fieldState.invalid}
                  onChange={(e) => {
                    field.onChange(e);
                    setUsername(e.target.value);
                  }}
                />

                {isCheckingUsername && (
                  <Loader2 className="h-4 w-4 animate-spin" />
                )}

                {!isCheckingUsername && usernameMessage && (
                  <p
                    className={`text-sm ${
                      usernameMessage === "Username is available"
                        ? "text-green-500"
                        : "text-red-500"
                    }`}
                  >
                    {usernameMessage}
                  </p>
                )}

                {fieldState.invalid && (
                  <FieldError errors={[fieldState.error]} />
                )}
              </Field>
            )}
          />

          {/* Email */}
          <Controller
            name="email"
            control={form.control}
            render={({ field, fieldState }) => (
              <Field data-invalid={fieldState.invalid}>
                <FieldLabel htmlFor="email">
                  Email
                </FieldLabel>

                <Input
                  {...field}
                  id="email"
                  type="email"
                  aria-invalid={fieldState.invalid}
                />

                <FieldDescription>
                  We will send you a verification code.
                </FieldDescription>

                {fieldState.invalid && (
                  <FieldError errors={[fieldState.error]} />
                )}
              </Field>
            )}
          />

          {/* Password */}
          <Controller
            name="password"
            control={form.control}
            render={({ field, fieldState }) => (
              <Field data-invalid={fieldState.invalid}>
                <FieldLabel htmlFor="password">
                  Password
                </FieldLabel>

                <Input
                  {...field}
                  id="password"
                  type="password"
                  placeholder="password"
                  aria-invalid={fieldState.invalid}
                />

                {fieldState.invalid && (
                  <FieldError errors={[fieldState.error]} />
                )}
              </Field>
            )}
          />

        </FieldGroup>

        {/* Submit */}
        <Button
          type="submit"
          className="w-full"
          disabled={isSubmitting}
        >
          {isSubmitting ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Please wait
            </>
          ) : (
            "Sign Up"
          )}
        </Button>
      </form>

      {/* Sign in */}
      <div className="mt-4 text-center">
        <p className="text-sm text-gray-600">
          Already a member?{" "}
          <Link
            href="/sign-in"
            className="font-medium text-blue-600 hover:text-blue-800"
          >
            Sign in
          </Link>
        </p>
      </div>

    </div>
  </div>
);


}
export default page