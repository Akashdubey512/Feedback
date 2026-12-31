'use client';

import { Suspense, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import axios, { AxiosError } from 'axios';
import { Loader2 } from 'lucide-react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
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
import { ApiResponse } from '@/types/ApiResponse';

const newPasswordSchema = z
  .object({
    password: z
      .string()
      .min(6, { message: 'Password must be at least 6 characters long' }),
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

function ResetPasswordForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get('token') ?? '';
  const [isSubmitting, setIsSubmitting] = useState(false);

  const form = useForm<z.infer<typeof newPasswordSchema>>({
    resolver: zodResolver(newPasswordSchema),
    defaultValues: {
      password: '',
      confirmPassword: '',
    },
  });

  const onSubmit = async (data: z.infer<typeof newPasswordSchema>) => {
    if (!token) {
      toast.add({
        title: 'Invalid link',
        description: 'Reset token is missing from the URL.',
        type: 'error',
      });
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await axios.post<ApiResponse>('/api/reset-password', {
        token,
        password: data.password,
      });

      toast.add({
        title: 'Password updated',
        description: response.data.message,
        type: 'success',
      });
      router.replace('/sign-in');
    } catch (error) {
      const axiosError = error as AxiosError<ApiResponse>;
      toast.add({
        title: 'Reset failed',
        description:
          axiosError.response?.data.message ?? 'Link is invalid or expired',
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
              Reset password
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Choose a new password for your account.
            </p>
          </div>

          {!token ? (
            <div className="space-y-4">
              <p className="border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">
                This reset link is missing a token. Request a new one.
              </p>
              <Button
                nativeButton={false}
                render={<Link href="/forgot-password" />}
                className="h-10 w-full bg-foreground font-semibold text-white hover:bg-foreground/90"
              >
                Request reset link
              </Button>
            </div>
          ) : (
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-5">
              <FieldGroup>
                <Controller
                  name="password"
                  control={form.control}
                  render={({ field, fieldState }) => (
                    <Field data-invalid={fieldState.invalid}>
                      <FieldLabel htmlFor="password">New password</FieldLabel>
                      <Input
                        {...field}
                        id="password"
                        type="password"
                        placeholder="At least 6 characters"
                        className="h-10 bg-background"
                        aria-invalid={fieldState.invalid}
                      />
                      {fieldState.invalid && (
                        <FieldError errors={[fieldState.error]} />
                      )}
                    </Field>
                  )}
                />

                <Controller
                  name="confirmPassword"
                  control={form.control}
                  render={({ field, fieldState }) => (
                    <Field data-invalid={fieldState.invalid}>
                      <FieldLabel htmlFor="confirmPassword">
                        Confirm password
                      </FieldLabel>
                      <Input
                        {...field}
                        id="confirmPassword"
                        type="password"
                        placeholder="Repeat new password"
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
                    Updating...
                  </>
                ) : (
                  'Update password'
                )}
              </Button>
            </form>
          )}

          <p className="mt-6 border-t border-border pt-4 text-center text-sm text-muted-foreground">
            Back to{' '}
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
}

export default function ResetPasswordPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-background text-sm text-muted-foreground">
          Loading...
        </div>
      }
    >
      <ResetPasswordForm />
    </Suspense>
  );
}
