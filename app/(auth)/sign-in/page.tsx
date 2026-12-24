'use client'
import { zodResolver } from "@hookform/resolvers/zod"
import { Field } from "@/components/ui/field"
import { FieldGroup, FieldLabel,FieldError, FieldDescription} from "@/components/ui/field"
import { Controller,useForm } from "react-hook-form"
import { Input } from "@/components/ui/input"
import * as z from "zod"
import {useState } from "react"
import { toast } from "@/components/ui/toast"
import { useRouter } from "next/navigation"
import { signInSchema } from "@/schemas/signInSchema"
import { Loader2 } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { signIn } from "next-auth/react"


const page = () =>{
  const [isSubmitting,setIsSubmitting] = useState(false)
  const router = useRouter();

  const form =useForm<z.infer<typeof signInSchema>>({
    resolver:zodResolver(signInSchema)
  })

 
  const onSubmit = async(data:z.infer<typeof signInSchema>)=>{
       const result =  await signIn('credentials',{
            redirect:false,
            identifier:data.identifier,
            password:data.password
        }
        )
        if(result?.error){
          toast.add({
            title:"Login failed",
            description:"Incorrect username or password",
            type:"error"
          }
          )
        }
        if(result?.url){
          router.replace('/dashboard')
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
          Sign in to start your anonymous adventure
        </p>
      </div>

      <form
        onSubmit={form.handleSubmit(onSubmit)}
        className="space-y-6"
      >
        <FieldGroup>

          {/* Username or email*/}
          <Controller
            name="identifier"
            control={form.control}
            render={({ field, fieldState }) => (
              <Field data-invalid={fieldState.invalid}>
                <FieldLabel htmlFor="username">
                  Username or email
                </FieldLabel>

                <Input
                  {...field}
                  id="username"
                  aria-invalid={fieldState.invalid}
                  onChange={(e) => {
                    field.onChange(e);
                  }}
                />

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
            "Sign In"
          )}
        </Button>
      </form>
      {/* Sign up */}
      <div className="mt-4 text-center">
        <p className="text-sm text-gray-600">
          Not have an account{" "}
          <Link
            href="/sign-up"
            className="font-medium text-blue-600 hover:text-blue-800"
          >
            Sign up
          </Link>
        </p>
      </div>

    </div>
  </div>
);

}

export default page