'use client'

import React ,{Suspense} from 'react'
import { useParams, useRouter } from 'next/navigation'
import { toast } from '@/components/ui/toast'
import {z} from "zod"
import { verifySchema } from '@/schemas/verifySchema'
import { zodResolver } from '@hookform/resolvers/zod'
import axios,  {AxiosError} from 'axios'
import { ApiResponse } from '@/types/ApiResponse'
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field"
import { FieldGroup, FieldLabel,FieldError, FieldDescription} from "@/components/ui/field"
import { Controller,useForm } from "react-hook-form"
import { Input } from "@/components/ui/input"


const VerifyPage = () => {
    const router = useRouter()
    const param  = useParams<{username:string}>()

    const form =useForm<z.infer<typeof verifySchema>>({
        resolver:zodResolver(verifySchema),
        defaultValues:{
          code:''
        }
    })

    const onSubmit = async (data:z.infer<typeof verifySchema>)=>{
        try {
            const response = await axios.post(`/api/verify-code`,{
                reqUsername:param.username,
                reqVerifyCode:data.code
            })

            toast.add({
                title:"Success",
                description:response.data.message,
                type:"success"
            })
            router.replace(`/sign-in`);
            
        } catch (error) {
            console.error("Error in verifying user",error)
                  const axiosError = error as AxiosError<ApiResponse>;
                  let errorMessage = axiosError.response?.data.message
                  toast.add({
                    title:"Verification failed",
                    description: errorMessage,
                    type:"error"
                  })
        }
    }

return (
  <div className="flex justify-center items-center min-h-screen bg-gray-100">
    <div className="w-full max-w-md p-8 space-y-8 bg-white rounded-lg shadow-md">
      <div className="text-center">
        <h1 className="text-4xl font-extrabold tracking-tight lg:text-5xl mb-6">
          Verify Your Account
        </h1>

        <p className="mb-4">
          Enter the verification code sent to your email
        </p>
      </div>

      <form
        onSubmit={form.handleSubmit(onSubmit)}
        className="space-y-6"
      >
        <FieldGroup>
          <Controller
            name="code"
            control={form.control}
            render={({ field, fieldState }) => (
              <Field data-invalid={fieldState.invalid}>
                <FieldLabel htmlFor="code">
                  Verification Code
                </FieldLabel>

                <Input
                  {...field}
                  id="code"
                  aria-invalid={fieldState.invalid}
                />

                {fieldState.invalid && (
                  <FieldError errors={[fieldState.error]} />
                )}
              </Field>
            )}
          />
        </FieldGroup>

        <Button type="submit">Verify</Button>
      </form>
    </div>
  </div>
);
}

export default function Page() {
  return (
    <Suspense fallback={<div>Loading...</div>}>
      <VerifyPage />
    </Suspense>
  );
}