
'use client';

import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import axios, { AxiosError } from 'axios';
import { Loader2 } from 'lucide-react';
import { useCompletion } from '@ai-sdk/react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import * as z from 'zod';

import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
} from '@/components/ui/field';
import { Textarea } from '@/components/ui/textarea';

import { ApiResponse } from '@/types/ApiResponse';
import  {messageSchema}  from '@/schemas/messageSchem';
import { toast } from '@/components/ui/toast';

const specialChar = '||';

const parseStringMessages = (messageString: string): string[] => {
  return messageString
    .split(specialChar)
    .map((message) => message.trim())
    .filter(Boolean);
};

const initialMessageString =
  "What's your favorite movie?||Do you have any pets?||What's your dream job?";

function SendMessageContent() {
  const params = useParams();
  const username = params.username;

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

  const messageContent = form.watch('content');

  const handleMessageClick = (message: string) => {
    form.setValue('content', message, {
      shouldValidate: true,
      shouldDirty: true,
    });
  };

  const onSubmit = async (data: z.infer<typeof messageSchema>) => {
    setIsLoading(true);

    try {
      const response = await axios.post<ApiResponse>(
        '/api/send-message',
        {
          ...data,
          username,
        }
      );

      toast.add({
        title: response.data.message,
        type: 'default',
      });

      form.reset();
    } catch (error) {
      const axiosError = error as AxiosError<ApiResponse>;

      toast.add({
        title: 'Error',
        description:
          axiosError.response?.data?.message ??
          'Failed to send message',
        type: 'error',
      });
    } finally {
      setIsLoading(false);
    }
  };

  const fetchSuggestedMessages = async () => {
  try {
    await complete('');
  } catch (error) {
    console.error('Error fetching messages:', error);
  }
  
};

  return (
    <div className="container mx-auto my-8 max-w-4xl rounded-lg bg-background p-6">

      <h1 className="mb-6 text-center text-4xl font-bold">
        Public Profile Link
      </h1>

      {/* Send Message Form */}

      <form
        onSubmit={form.handleSubmit(onSubmit)}
        className="space-y-6"
      >
        <FieldGroup>
          <Controller
            name="content"
            control={form.control}
            render={({ field, fieldState }) => (
              <Field data-invalid={fieldState.invalid}>
                <FieldLabel htmlFor="message-content">
                  Send Anonymous Message to @{username}
                </FieldLabel>

                <Textarea
                  {...field}
                  id="message-content"
                  placeholder="Write your anonymous message here"
                  className="min-h-32 resize-none"
                  aria-invalid={fieldState.invalid}
                />

                {fieldState.invalid && (
                  <FieldError errors={[fieldState.error]} />
                )}
              </Field>
            )}
          />
        </FieldGroup>

        <div className="flex justify-center">
          <Button
            type="submit"
            disabled={isLoading || !messageContent?.trim()}
          >
            {isLoading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Please wait
              </>
            ) : (
              'Send It'
            )}
          </Button>
        </div>
      </form>

      {/* AI Suggested Messages */}

      <div className="my-8 space-y-4">
        <div className="space-y-2">
          <Button
            type="button"
            onClick={fetchSuggestedMessages}
            disabled={isSuggestLoading}
            className="my-4"
          >
            {isSuggestLoading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Generating...
              </>
            ) : (
              'Suggest Messages'
            )}
          </Button>

          <p className="text-sm text-muted-foreground">
            Click on any message below to select it.
          </p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Suggested Messages</CardTitle>
          </CardHeader>

          <CardContent className="flex flex-col gap-3">
            {error ? (
              <p className="text-sm text-destructive">
                {error.message}
              </p>
            ) : (
              parseStringMessages(completion).map((message, index) => (
                <Button
                  key={index}
                  type="button"
                  variant="outline"
                  className="h-auto min-h-10 whitespace-normal py-3 text-left"
                  onClick={() => handleMessageClick(message)}
                >
                  {message}
                </Button>
              ))
            )}
          </CardContent>
        </Card>
        
      </div>

      <Separator className="my-6" />

      {/* Create Account */}

      <div className="text-center">
        <p className="mb-4 text-muted-foreground">
          Get Your Own Message Board
        </p>

        <Button >
          <Link href="/sign-up">
            Create Your Account
          </Link>
        </Button>
      </div>

    </div>
  );
}


import { Suspense } from 'react';

export default function SendMessage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center">
          Loading profile...
        </div>
      }
    >
      <SendMessageContent />
    </Suspense>
  );
}