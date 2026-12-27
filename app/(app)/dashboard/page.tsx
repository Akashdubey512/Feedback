
'use client';

import { MessageCard } from '@/components/MessageCard';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { Switch } from '@/components/ui/switch';
import { message } from '@/model/user';
import { ApiResponse } from '@/types/ApiResponse';
import { zodResolver } from '@hookform/resolvers/zod';
import axios, { AxiosError } from 'axios';
import { Loader2, RefreshCcw } from 'lucide-react';
import { User } from 'next-auth';
import { useSession } from 'next-auth/react';
import React, { useCallback, useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { acceptMessageSchema } from '@/schemas/acceptMessageSchema';
import { toast } from '@/components/ui/toast';
import { z } from 'zod';

function UserDashboard() {
  const [messages, setMessages] = useState<message[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isSwitchLoading, setIsSwitchLoading] = useState(false);
  const [profileUrl, setProfileUrl] = useState('');

  const { data: session } = useSession();

  const form = useForm<z.infer<typeof acceptMessageSchema>>({
    resolver: zodResolver(acceptMessageSchema),
    defaultValues: {
      acceptingMessages: false,
    },
  });

  const { watch, setValue } = form;
  const acceptMessages = watch('acceptingMessages');

  // Handle message deletion
  const handleDeleteMessage = (messageId: string) => {
    setMessages((prevMessages) =>
      prevMessages.filter(
        (msg) => msg._id.toString() !== messageId
      )
    );
  };

  // Fetch message acceptance settings
  const fetchAcceptMessages = useCallback(async () => {
    setIsSwitchLoading(true);

    try {
      const response = await axios.get<ApiResponse>(
        '/api/accept-messages'
      );

      setValue(
        'acceptingMessages',
        response.data.isAcceptingMessages as boolean
      );
    } catch (error) {
      const axiosError = error as AxiosError<ApiResponse>;

      toast.add({
        title: 'Error',
        description:
          axiosError.response?.data.message ??
          'Failed to fetch message settings',
        type: 'error',
      });
    } finally {
      setIsSwitchLoading(false);
    }
  }, [setValue]);

  // Fetch messages
  const fetchMessages = useCallback(
    async (refresh: boolean = false) => {
      setIsLoading(true);

      try {
        const response = await axios.get<ApiResponse>(
          '/api/get-messages'
        );

        setMessages(response.data.messages || []);

        if (refresh) {
          toast.add({
            title: 'Refreshed Messages',
            description: 'Showing latest messages',
          });
        }
      } catch (error) {
        const axiosError = error as AxiosError<ApiResponse>;

        toast.add({
          title: 'Error',
          description:
            axiosError.response?.data.message ??
            'Failed to fetch messages',
          type: 'error',
        });
      } finally {
        setIsLoading(false);
      }
    },
    []
  );

  // Fetch initial data
  useEffect(() => {
    if (!session?.user) return;

    fetchMessages();
    fetchAcceptMessages();
  }, [session?.user, fetchMessages, fetchAcceptMessages]);

  // Generate profile URL
  useEffect(() => {
    if (!session?.user) return;

    const { username } = session.user as User;

    setProfileUrl(
      `${window.location.origin}/u/${username}`
    );
  }, [session?.user]);

  // Handle switch change
  const handleSwitchChange = async (checked: boolean) => {
    setIsSwitchLoading(true);

    try {
      const response = await axios.post<ApiResponse>(
        '/api/accept-messages',
        {
          acceptMessages: checked,
        }
      );

      setValue(
        'acceptingMessages',
        response.data.isAcceptingMessages as boolean
      );

      toast.add({
        title: response.data.message,
        type: 'default',
      });
    } catch (error) {
      const axiosError = error as AxiosError<ApiResponse>;

      toast.add({
        title: 'Error',
        description:
          axiosError.response?.data.message ??
          'Failed to update message settings',
        type: 'error',
      });
    } finally {
      setIsSwitchLoading(false);
    }
  };

  // Copy profile URL
  const copyToClipboard = async () => {
    try {
      await navigator.clipboard.writeText(profileUrl);

      toast.add({
        title: 'URL Copied!',
        description: 'Profile URL has been copied to clipboard.',
      });
    } catch {
      toast.add({
        title: 'Error',
        description: 'Failed to copy profile URL.',
        type: 'error',
      });
    }
  };

  if (!session?.user) {
    return <div></div>;
  }

  return (
    <div className="my-8 mx-4 md:mx-8 lg:mx-auto p-6 bg-white rounded w-full max-w-6xl">
      <h1 className="text-4xl font-bold mb-4">
        User Dashboard
      </h1>

      {/* Profile URL */}
      <div className="mb-4">
        <h2 className="text-lg font-semibold mb-2">
          Copy Your Unique Link
        </h2>

        <div className="flex items-center">
          <input
            type="text"
            value={profileUrl}
            disabled
            className="input input-bordered w-full p-2 mr-2"
          />

          <Button
            onClick={copyToClipboard}
            disabled={!profileUrl}
          >
            Copy
          </Button>
        </div>
      </div>

      {/* Accept Messages Switch */}
      <div className="mb-4 flex items-center">
        <Switch
          checked={!!acceptMessages}
          onCheckedChange={handleSwitchChange}
          disabled={isSwitchLoading}
        />

        <span className="ml-2">
          Accept Messages: {acceptMessages ? 'On' : 'Off'}
        </span>
      </div>

      <Separator />

      {/* Refresh Messages */}
      <Button
        className="mt-4"
        variant="outline"
        onClick={() => fetchMessages(true)}
        disabled={isLoading}
      >
        {isLoading ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          <RefreshCcw className="h-4 w-4" />
        )}
      </Button>

      {/* Messages */}
      <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-6">
        {messages.length > 0 ? (
          messages.map((msg) => (
            <MessageCard
              key={msg._id.toString()}
              message={msg}
              onMessageDelete={handleDeleteMessage}
            />
          ))
        ) : (
          <p>No messages to display.</p>
        )}
      </div>
    </div>
  );
}

export default UserDashboard;
