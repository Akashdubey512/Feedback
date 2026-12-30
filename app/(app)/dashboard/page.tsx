'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import axios, { AxiosError } from 'axios';
import {
  Check,
  Copy,
  ExternalLink,
  Loader2,
  RefreshCcw,
  Search,
} from 'lucide-react';
import { User } from 'next-auth';
import { useSession } from 'next-auth/react';
import { z } from 'zod';

import { MessageCard } from '@/components/MessageCard';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { toast } from '@/components/ui/toast';
import { message } from '@/model/user';
import { acceptMessageSchema } from '@/schemas/acceptMessageSchema';
import { ApiResponse } from '@/types/ApiResponse';

function DashboardSkeleton() {
  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-10 sm:px-6">
      <div className="h-9 w-48 animate-pulse bg-muted" />
      <div className="h-28 w-full animate-pulse border border-border bg-white" />
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="h-32 animate-pulse border border-border bg-white" />
        <div className="h-32 animate-pulse border border-border bg-white" />
      </div>
    </div>
  );
}

function UserDashboard() {
  const [messages, setMessages] = useState<message[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isSwitchLoading, setIsSwitchLoading] = useState(false);
  const [profileUrl, setProfileUrl] = useState('');
  const [copied, setCopied] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const { data: session, status } = useSession();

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
      prevMessages.filter((msg) => msg._id.toString() !== messageId)
    );
  };

  // Fetch message acceptance settings
  const fetchAcceptMessages = useCallback(async () => {
    setIsSwitchLoading(true);
    try {
      const response = await axios.get<ApiResponse>('/api/accept-messages');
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
  const fetchMessages = useCallback(async (refresh: boolean = false) => {
    setIsLoading(true);
    try {
      const response = await axios.get<ApiResponse>('/api/get-messages');
      setMessages(response.data.messages || []);

      if (refresh) {
        toast.add({
          title: 'Inbox refreshed',
          description: 'Showing your latest messages.',
          type: 'success',
        });
      }
    } catch (error) {
      const axiosError = error as AxiosError<ApiResponse>;
      toast.add({
        title: 'Error',
        description:
          axiosError.response?.data.message ?? 'Failed to fetch messages',
        type: 'error',
      });
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Fetch initial data
  const userId = session?.user?._id;
  useEffect(() => {
    // FIX: Depend on primitive `userId` instead of `session?.user` object reference to avoid unnecessary refetches
    if (!userId) return;

    fetchMessages();
    fetchAcceptMessages();
  }, [userId, fetchMessages, fetchAcceptMessages]);

  // Generate profile URL
  const username = (session?.user as User | undefined)?.username;
  useEffect(() => {
    if (!username) return;
    setProfileUrl(`${window.location.origin}/u/${username}`);
  }, [username]);

  // Handle switch change
  const handleSwitchChange = async (checked: boolean) => {
    setIsSwitchLoading(true);
    try {
      const response = await axios.post<ApiResponse>('/api/accept-messages', {
        acceptMessages: checked,
      });

      setValue(
        'acceptingMessages',
        response.data.isAcceptingMessages as boolean
      );

      toast.add({
        title: response.data.message,
        type: 'success',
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

  // Copy profile URL with check feedback
  const copyToClipboard = async () => {
    if (!profileUrl) return;
    try {
      await navigator.clipboard.writeText(profileUrl);
      setCopied(true);
      toast.add({
        title: 'Link copied',
        description: 'Profile URL copied to clipboard.',
        type: 'success',
      });
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.add({
        title: 'Error',
        description: 'Failed to copy profile URL.',
        type: 'error',
      });
    }
  };

  const filteredMessages = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return messages;
    return messages.filter((msg) => msg.content.toLowerCase().includes(q));
  }, [messages, searchQuery]);

  if (status === 'loading' || !session?.user) {
    return <DashboardSkeleton />;
  }

  return (
    <main className="mx-auto w-full max-w-6xl flex-1 space-y-8 px-4 py-10 sm:px-6">
      {/* Page Header */}
      <div className="flex flex-col gap-4 border-b border-border pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold tracking-[0.12em] text-muted-foreground uppercase">
            Dashboard
          </p>
          <h1 className="mt-1 text-3xl font-bold tracking-tight text-foreground">
            Your Inbox
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Signed in as{' '}
            <span className="font-medium text-foreground">@{username}</span>
            {' · '}
            <span>
              {messages.length} {messages.length === 1 ? 'message' : 'messages'}
            </span>
          </p>
        </div>

        {username && (
          <Button
            variant="outline"
            size="sm"
            nativeButton={false}
            render={<Link href={`/u/${username}`} target="_blank" />}
            className="w-fit border-foreground/20 bg-white font-medium text-foreground hover:bg-muted"
          >
            Open public page
            <ExternalLink className="size-3.5" />
          </Button>
        )}
      </div>

      {/* Link & Availability Control Bar */}
      <section className="border border-border border-t-4 border-t-primary bg-white p-5 sm:p-6">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="flex-1 space-y-2">
            <label
              htmlFor="profile-url"
              className="block text-sm font-semibold text-foreground"
            >
              Shareable link
            </label>
            <div className="flex flex-col gap-2 sm:flex-row">
              <Input
                id="profile-url"
                type="text"
                value={profileUrl}
                readOnly
                className="h-10 bg-background font-mono text-xs text-foreground sm:text-sm"
              />
              <Button
                onClick={copyToClipboard}
                disabled={!profileUrl}
                className="h-10 shrink-0 bg-primary px-5 font-semibold text-primary-foreground hover:bg-[#e5b712]"
              >
                {copied ? (
                  <>
                    <Check className="size-4" />
                    Copied
                  </>
                ) : (
                  <>
                    <Copy className="size-4" />
                    Copy link
                  </>
                )}
              </Button>
            </div>
          </div>

          <div className="flex items-center justify-between gap-4 border-t border-border pt-4 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-6">
            <div>
              <p className="text-sm font-semibold text-foreground">
                Accept messages
              </p>
              <p className="text-xs text-muted-foreground">
                {acceptMessages ? 'Currently open' : 'Paused for now'}
              </p>
            </div>
            <Switch
              checked={!!acceptMessages}
              onCheckedChange={handleSwitchChange}
              disabled={isSwitchLoading}
              aria-label="Toggle accepting anonymous messages"
            />
          </div>
        </div>
      </section>

      {/* Messages List */}
      <section className="space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <h2 className="text-lg font-semibold text-foreground">
            Messages{' '}
            <span className="ml-1 text-sm font-normal text-muted-foreground tabular-nums">
              ({filteredMessages.length})
            </span>
          </h2>

          <div className="flex items-center gap-2">
            <div className="relative flex-1 sm:w-64 sm:flex-none">
              <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                type="text"
                placeholder="Search messages"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="h-9 bg-white pl-8 text-sm"
              />
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => fetchMessages(true)}
              disabled={isLoading}
              className="h-9 border-foreground/20 bg-white px-3 text-foreground hover:bg-muted"
            >
              {isLoading ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <RefreshCcw className="size-4" />
              )}
              <span className="hidden sm:inline">Refresh</span>
            </Button>
          </div>
        </div>

        {isLoading && messages.length === 0 ? (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="h-32 animate-pulse border border-border bg-white" />
            <div className="h-32 animate-pulse border border-border bg-white" />
          </div>
        ) : filteredMessages.length > 0 ? (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {filteredMessages.map((msg) => (
              <MessageCard
                key={msg._id.toString()}
                message={msg}
                onMessageDelete={handleDeleteMessage}
              />
            ))}
          </div>
        ) : (
          <div className="border border-dashed border-foreground/20 bg-white px-6 py-14 text-center">
            <h3 className="text-base font-semibold text-foreground">
              {searchQuery ? 'No matching messages' : 'No messages yet'}
            </h3>
            <p className="mx-auto mt-1.5 max-w-sm text-sm text-muted-foreground">
              {searchQuery
                ? 'Try a different keyword or clear the search box.'
                : 'Share your link with friends or teammates to receive your first anonymous note.'}
            </p>
            {searchQuery ? (
              <Button
                variant="outline"
                size="sm"
                onClick={() => setSearchQuery('')}
                className="mt-5 border-foreground/20 bg-white"
              >
                Clear search
              </Button>
            ) : (
              <Button
                size="sm"
                onClick={copyToClipboard}
                disabled={!profileUrl}
                className="mt-5 bg-primary font-semibold text-primary-foreground hover:bg-[#e5b712]"
              >
                <Copy className="size-4" />
                Copy your link
              </Button>
            )}
          </div>
        )}
      </section>
    </main>
  );
}

export default UserDashboard;
