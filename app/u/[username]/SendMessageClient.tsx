'use client';

import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import axios, { AxiosError } from 'axios';
import { Loader2, RefreshCw } from 'lucide-react';
import { useCompletion } from '@ai-sdk/react';
import Link from 'next/link';
import * as z from 'zod';

import { Button } from '@/components/ui/button';
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
} from '@/components/ui/field';
import { Textarea } from '@/components/ui/textarea';
import { ApiResponse } from '@/types/ApiResponse';
import { messageSchema } from '@/schemas/messageSchem';
import { toast } from '@/components/ui/toast';

const specialChar = '||';

const parseStringMessages = (messageString: string): string[] => {
  return messageString
    .trim()
    .replace(/^['"]+|['"]+$/g, '')
    .split(specialChar)
    .map((message) => message.trim())
    .filter(Boolean);
};

const initialMessageString =
  "What's your favorite movie?||Do you have any pets?||What's your dream job?";

const getSuggestErrorMessage = (error: Error): string => {
  const raw = error.message?.trim();
  if (!raw) {
    return 'Failed to load suggested messages. Please try again.';
  }

  try {
    const parsed: unknown = JSON.parse(raw);
    if (
      parsed &&
      typeof parsed === 'object' &&
      'message' in parsed &&
      typeof parsed.message === 'string' &&
      parsed.message.trim()
    ) {
      return parsed.message.trim();
    }
  } catch {
    // not JSON, show raw text
  }

  return raw;
};

type SendMessageClientProps = {
  username: string;
  exists: boolean;
  isAcceptingMessages: boolean;
};

export function SendMessageClient({
  username,
  exists,
  isAcceptingMessages,
}: SendMessageClientProps) {
  const [isLoading, setIsLoading] = useState(false);

  const {
    complete,
    completion,
    isLoading: isSuggestLoading,
    error,
  } = useCompletion({
    api: '/api/suggest-messages',
    initialCompletion: initialMessageString,
    streamProtocol: 'text',
  });

  const form = useForm<z.infer<typeof messageSchema>>({
    resolver: zodResolver(messageSchema),
    defaultValues: {
      content: '',
    },
  });

  const messageContent = form.watch('content') ?? '';
  const suggestedMessages = parseStringMessages(completion);

  const handleMessageClick = (message: string) => {
    form.setValue('content', message, {
      shouldValidate: true,
      shouldDirty: true,
    });
  };

  const onSubmit = async (data: z.infer<typeof messageSchema>) => {
    setIsLoading(true);
    try {
      const response = await axios.post<ApiResponse>('/api/send-message', {
        ...data,
        username,
      });

      toast.add({
        title: response.data.message || 'Message sent',
        type: 'success',
      });

      form.reset();
    } catch (error) {
      const axiosError = error as AxiosError<ApiResponse>;
      toast.add({
        title: 'Error',
        description:
          axiosError.response?.data?.message ?? 'Failed to send message',
        type: 'error',
      });
    } finally {
      setIsLoading(false);
    }
  };

  const fetchSuggestedMessages = async () => {
    try {
      await complete('');
    } catch (err) {
      console.error('Error fetching messages:', err);
    }
  };

  return (
    <div className="flex min-h-screen flex-col">
      <header className="border-b border-border bg-white">
        <div className="mx-auto flex h-14 max-w-3xl items-center justify-between px-4 sm:px-6">
          <Link
            href="/"
            className="flex items-center gap-2 text-sm font-semibold text-foreground"
          >
            <span className="flex size-7 items-center justify-center rounded-sm bg-primary text-[11px] font-extrabold text-primary-foreground">
              TF
            </span>
            <span>True Feedback</span>
          </Link>

          <Link
            href="/sign-up"
            className="text-xs font-medium text-muted-foreground hover:text-foreground"
          >
            Create your own link
          </Link>
        </div>
      </header>

      <main className="mx-auto w-full max-w-2xl flex-1 space-y-10 px-4 py-12 sm:px-6 md:py-16">
        {!exists ? (
          <section className="border border-border border-t-4 border-t-primary bg-white p-8 text-center">
            <h1 className="text-2xl font-bold tracking-tight text-foreground">
              User not found
            </h1>
            <p className="mt-2 text-sm text-muted-foreground">
              No account exists for{' '}
              <span className="font-medium text-foreground">@{username}</span>.
              Double-check the link and try again.
            </p>
            <div className="mt-6 flex items-center justify-center gap-3">
              <Button
                size="sm"
                nativeButton={false}
                render={<Link href="/" />}
                variant="outline"
                className="border-foreground/20 bg-white"
              >
                Go home
              </Button>
              <Button
                size="sm"
                nativeButton={false}
                render={<Link href="/sign-up" />}
                className="bg-primary font-semibold text-primary-foreground hover:bg-[#e5b712]"
              >
                Claim @{username}
              </Button>
            </div>
          </section>
        ) : (
          <>
            <div>
              <p className="text-xs font-semibold tracking-[0.12em] text-muted-foreground uppercase">
                Anonymous note
              </p>
              <h1 className="mt-2 text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
                Write to{' '}
                <span className="inline-block bg-primary px-1.5 pb-0.5 text-primary-foreground">
                  @{username}
                </span>
              </h1>
              <p className="mt-2.5 text-sm text-muted-foreground">
                Your identity is never attached or stored with this message.
              </p>
            </div>

            {!isAcceptingMessages ? (
              <section className="border border-border border-t-4 border-t-primary bg-white p-7">
                <h2 className="text-lg font-semibold text-foreground">
                  Messages are paused
                </h2>
                <p className="mt-1.5 text-sm text-muted-foreground">
                  @{username} isn&apos;t accepting anonymous messages right now.
                  Check back later.
                </p>
              </section>
            ) : (
              <>
                <section className="border border-border border-t-4 border-t-primary bg-white p-6 sm:p-7">
                  <form
                    onSubmit={form.handleSubmit(onSubmit)}
                    className="space-y-5"
                  >
                    <FieldGroup>
                      <Controller
                        name="content"
                        control={form.control}
                        render={({ field, fieldState }) => (
                          <Field data-invalid={fieldState.invalid}>
                            <div className="flex items-center justify-between">
                              <FieldLabel
                                htmlFor="message-content"
                                className="text-sm font-semibold text-foreground"
                              >
                                Your message
                              </FieldLabel>
                              <span
                                className={`font-mono text-xs tabular-nums ${
                                  messageContent.length > 500
                                    ? 'text-destructive'
                                    : 'text-muted-foreground'
                                }`}
                              >
                                {messageContent.length}/500
                              </span>
                            </div>

                            <Textarea
                              {...field}
                              id="message-content"
                              placeholder="Write your anonymous message here..."
                              className="min-h-36 resize-none bg-background p-3.5 text-sm leading-relaxed"
                              aria-invalid={fieldState.invalid}
                            />

                            {fieldState.invalid && (
                              <FieldError errors={[fieldState.error]} />
                            )}
                          </Field>
                        )}
                      />
                    </FieldGroup>

                    <div className="flex items-center justify-end">
                      <Button
                        type="submit"
                        size="lg"
                        disabled={isLoading || !messageContent.trim()}
                        className="h-10 w-full bg-foreground px-6 text-sm font-semibold text-white hover:bg-foreground/90 sm:w-auto"
                      >
                        {isLoading ? (
                          <>
                            <Loader2 className="size-4 animate-spin" />
                            Sending...
                          </>
                        ) : (
                          'Send message'
                        )}
                      </Button>
                    </div>
                  </form>
                </section>

                <section className="space-y-4">
                  <div className="flex flex-col gap-3 border-b border-border pb-3 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <h2 className="text-base font-semibold text-foreground">
                        Prompt ideas
                      </h2>
                      <p className="text-xs text-muted-foreground">
                        Select a question to drop it into the box above.
                      </p>
                    </div>

                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={fetchSuggestedMessages}
                      disabled={isSuggestLoading}
                      className="w-fit border-foreground/20 bg-white font-medium text-foreground hover:bg-accent"
                    >
                      {isSuggestLoading ? (
                        <>
                          <Loader2 className="size-3.5 animate-spin" />
                          Loading...
                        </>
                      ) : (
                        <>
                          <RefreshCw className="size-3.5" />
                          Suggest messages
                        </>
                      )}
                    </Button>
                  </div>

                  {error && (
                    <p
                      role="alert"
                      className="border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive"
                    >
                      {getSuggestErrorMessage(error)}
                    </p>
                  )}

                  {suggestedMessages.length > 0 ? (
                    <div className="divide-y divide-border border border-border bg-white">
                      {suggestedMessages.map((message, index) => (
                        <button
                          key={index}
                          type="button"
                          onClick={() => handleMessageClick(message)}
                          className="block w-full px-4 py-3.5 text-left text-sm text-foreground transition-colors hover:bg-accent"
                        >
                          {message}
                        </button>
                      ))}
                    </div>
                  ) : !error ? (
                    <div className="space-y-2">
                      <div className="h-11 animate-pulse border border-border bg-white" />
                      <div className="h-11 animate-pulse border border-border bg-white" />
                      <div className="h-11 animate-pulse border border-border bg-white" />
                    </div>
                  ) : null}
                </section>
              </>
            )}

            <section className="flex flex-col items-start justify-between gap-4 border-t border-border pt-8 sm:flex-row sm:items-center">
              <div>
                <h2 className="text-sm font-semibold text-foreground">
                  Want your own feedback page?
                </h2>
                <p className="text-xs text-muted-foreground">
                  Create a free account and claim your /u/username link.
                </p>
              </div>
              <Button
                size="sm"
                nativeButton={false}
                render={<Link href="/sign-up" />}
                className="bg-primary font-semibold text-primary-foreground hover:bg-[#e5b712]"
              >
                Create your account
              </Button>
            </section>
          </>
        )}
      </main>
    </div>
  );
}
