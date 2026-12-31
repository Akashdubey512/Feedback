'use client';

import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import axios, { AxiosError } from 'axios';
import { Loader2 } from 'lucide-react';
import Link from 'next/link';
import * as z from 'zod';

import { Button } from '@/components/ui/button';
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
} from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { toast } from '@/components/ui/toast';
import { forgotPasswordSchema } from '@/schemas/resetPasswordSchema';
import { ApiResponse } from '@/types/ApiResponse';

const ForgotPasswordPage = () => {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [sent, setSent] = useState(false);

  const form = useForm<z.infer<typeof forgotPasswordSchema>>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: {
      email: '',
    },
  });

  const onSubmit = async (data: z.infer<typeof forgotPasswordSchema>) => {
    setIsSubmitting(true);
    try {
      const response = await axios.post<ApiResponse>(
        '/api/forgot-password',
        data
      );
      setSent(true);
      toast.add({
        title: 'Check your email',
        description: response.data.message,
        type: 'success',
      });
    } catch (error) {
      const axiosError = error as AxiosError<ApiResponse>;
      toast.add({
        title: 'Request failed',
        description:
          axiosError.response?.data.message ?? 'Please try again later',
        type: 'error',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center px-4 py-12">
      <div className="w-full max-w-sm space-y-6">
        <Link
          href="/"
          className="inline-flex items-center gap-2.5 text-[15px] font-semibold tracking-tight text-foreground"
        >
          <span className="flex size-8 items-center justify-center rounded-sm bg-primary text-xs font-extrabold text-primary-foreground">
            TF
          </span>
          <span>True Feedback</span>
        </Link>

        <div className="border border-border border-t-4 border-t-primary bg-white p-7">
          <div className="mb-6">
            <h1 className="text-2xl font-bold tracking-tight text-foreground">
              Forgot password
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Enter your email and we&apos;ll send a reset link.
            </p>
          </div>

          {sent ? (
            <div className="space-y-4">
              <p className="border border-border bg-background p-3.5 text-sm text-foreground">
                If an account exists with that email, we sent a password reset
                link. Check your inbox (and spam folder).
              </p>
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setSent(false);
                  form.reset();
                }}
                className="h-10 w-full border-foreground/20 bg-white font-medium text-foreground hover:bg-muted"
              >
                Send another link
              </Button>
            </div>
          ) : (
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-5">
              <FieldGroup>
                <Controller
                  name="email"
                  control={form.control}
                  render={({ field, fieldState }) => (
                    <Field data-invalid={fieldState.invalid}>
                      <FieldLabel htmlFor="email">Email</FieldLabel>
                      <Input
                        {...field}
                        id="email"
                        type="email"
                        placeholder="you@example.com"
                        className="h-10 bg-background"
                        aria-invalid={fieldState.invalid}
                      />
                      {fieldState.invalid && (
                        <FieldError errors={[fieldState.error]} />
                      )}
                    </Field>
                  )}
                />
              </FieldGroup>

              <Button
                type="submit"
                className="h-10 w-full bg-foreground font-semibold text-white hover:bg-foreground/90"
                disabled={isSubmitting}
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="size-4 animate-spin" />
                    Sending...
                  </>
                ) : (
                  'Send reset link'
                )}
              </Button>
            </form>
          )}

          <p className="mt-6 border-t border-border pt-4 text-center text-sm text-muted-foreground">
            Remembered it?{' '}
            <Link
              href="/sign-in"
              className="font-semibold text-foreground underline decoration-primary decoration-2 underline-offset-4 hover:bg-accent"
            >
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
};

export default ForgotPasswordPage;
