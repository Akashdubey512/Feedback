'use client';

import React, { Suspense, useEffect, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import axios, { AxiosError } from 'axios';
import { Loader2 } from 'lucide-react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { z } from 'zod';

import { Button } from '@/components/ui/button';
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
} from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { toast } from '@/components/ui/toast';
import { verifySchema } from '@/schemas/verifySchema';
import { ApiResponse } from '@/types/ApiResponse';

const VerifyPage = () => {
  const router = useRouter();
  const param = useParams<{ username: string }>();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const [cooldown, setCooldown] = useState(0);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setInterval(() => {
      setCooldown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [cooldown]);

  const handleResend = async () => {
    if (cooldown > 0 || isResending) return;
    setIsResending(true);
    try {
      const response = await axios.post<ApiResponse>('/api/resend-code', {
        username: param.username,
      });
      toast.add({
        title: 'Code sent',
        description: response.data.message,
        type: 'success',
      });
      setCooldown(60);
    } catch (error) {
      const axiosError = error as AxiosError<ApiResponse>;
      toast.add({
        title: 'Could not resend code',
        description:
          axiosError.response?.data.message ?? 'Please try again later',
        type: 'error',
      });
    } finally {
      setIsResending(false);
    }
  };

  const form = useForm<z.infer<typeof verifySchema>>({
    resolver: zodResolver(verifySchema),
    defaultValues: {
      code: '',
    },
  });

  const onSubmit = async (data: z.infer<typeof verifySchema>) => {
    setIsSubmitting(true);
    try {
      const response = await axios.post('/api/verify-code', {
        reqUsername: param.username,
        reqVerifyCode: data.code,
      });

      toast.add({
        title: 'Account verified',
        description: response.data.message,
        type: 'success',
      });
      router.replace('/sign-in');
    } catch (error) {
      console.error('Error in verifying user', error);
      const axiosError = error as AxiosError<ApiResponse>;
      toast.add({
        title: 'Verification failed',
        description:
          axiosError.response?.data.message ?? 'Invalid verification code',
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
              Verify email
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Enter the 6-digit code sent for{' '}
              <span className="font-medium text-foreground">
                @{param.username}
              </span>
              .
            </p>
          </div>

          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-5">
            <FieldGroup>
              <Controller
                name="code"
                control={form.control}
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel htmlFor="code">Verification code</FieldLabel>
                    <Input
                      {...field}
                      id="code"
                      inputMode="numeric"
                      maxLength={6}
                      placeholder="000000"
                      className="h-12 bg-background text-center font-mono text-xl tracking-[0.45em]"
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
                  Verifying...
                </>
              ) : (
                'Verify account'
              )}
            </Button>
          </form>

          <div className="mt-5 flex items-center justify-between text-xs text-muted-foreground">
            <span>Didn&apos;t get the code?</span>
            <button
              type="button"
              onClick={handleResend}
              disabled={cooldown > 0 || isResending}
              className="font-semibold text-foreground underline decoration-primary decoration-2 underline-offset-4 hover:bg-accent disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isResending
                ? 'Sending...'
                : cooldown > 0
                  ? `Resend in ${cooldown}s`
                  : 'Resend code'}
            </button>
          </div>

          <p className="mt-5 border-t border-border pt-4 text-center text-sm text-muted-foreground">
            Wrong username?{' '}
            <Link
              href="/sign-up"
              className="font-semibold text-foreground underline decoration-primary decoration-2 underline-offset-4 hover:bg-accent"
            >
              Back to sign up
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
};

export default function Page() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-background text-sm text-muted-foreground">
          Loading...
        </div>
      }
    >
      <VerifyPage />
    </Suspense>
  );
}
