'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import axios, { AxiosError } from 'axios';
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  Loader2,
  QrCode,
  RefreshCcw,
  Search,
} from 'lucide-react';
import { User } from 'next-auth';
import { useSession } from 'next-auth/react';
import QRCode from 'qrcode';
import { z } from 'zod';

import { MessageCard } from '@/components/MessageCard';
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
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
  const [filterMode, setFilterMode] = useState<
    'newest' | 'oldest' | 'pinned' | 'unread'
  >('newest');
  const [qrDataUrl, setQrDataUrl] = useState('');
  const [isMarkingAll, setIsMarkingAll] = useState(false);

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

  const handleUpdateMessage = (
    messageId: string,
    updates: { isRead?: boolean; isPinned?: boolean }
  ) => {
    setMessages((prevMessages) =>
      prevMessages.map((msg) =>
        msg._id.toString() === messageId ? ({ ...msg, ...updates } as message) : msg
      )
    );
  };

  const handleMarkAllRead = async () => {
    setIsMarkingAll(true);
    try {
      await axios.patch<ApiResponse>('/api/mark-all-read');
      setMessages((prev) =>
        prev.map((msg) => ({ ...msg, isRead: true }) as message)
      );
      toast.add({
        title: 'All marked as read',
        type: 'success',
      });
    } catch (error) {
      const axiosError = error as AxiosError<ApiResponse>;
      toast.add({
        title: 'Error',
        description:
          axiosError.response?.data.message ?? 'Failed to mark messages read',
        type: 'error',
      });
    } finally {
      setIsMarkingAll(false);
    }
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
    const url = `${window.location.origin}/u/${username}`;
    setProfileUrl(url);
    QRCode.toDataURL(url, { width: 280, margin: 2 })
      .then(setQrDataUrl)
      .catch(() => setQrDataUrl(''));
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

  const unreadCount = useMemo(
    () => messages.filter((msg) => !msg.isRead).length,
    [messages]
  );

  const filteredMessages = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    let list = q
      ? messages.filter((msg) => msg.content.toLowerCase().includes(q))
      : [...messages];

    if (filterMode === 'pinned') {
      list = list.filter((msg) => Boolean(msg.isPinned));
    } else if (filterMode === 'unread') {
      list = list.filter((msg) => !msg.isRead);
    }

    list.sort((a, b) => {
      const pinDiff = Number(Boolean(b.isPinned)) - Number(Boolean(a.isPinned));
      if (pinDiff !== 0) return pinDiff;

      const timeA = new Date(a.creatdAt).getTime();
      const timeB = new Date(b.creatdAt).getTime();
      return filterMode === 'oldest' ? timeA - timeB : timeB - timeA;
    });

    return list;
  }, [messages, searchQuery, filterMode]);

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
            {unreadCount > 0 && (
              <>
                {' · '}
                <span className="font-medium text-foreground">
                  {unreadCount} unread
                </span>
              </>
            )}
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

              <AlertDialog>
                <AlertDialogTrigger
                  render={
                    <Button
                      variant="outline"
                      disabled={!qrDataUrl}
                      className="h-10 shrink-0 border-foreground/20 bg-white px-3.5 text-foreground hover:bg-muted"
                      aria-label="Show QR code"
                    />
                  }
                >
                  <QrCode className="size-4" />
                  <span className="sm:hidden">QR code</span>
                </AlertDialogTrigger>
                <AlertDialogContent className="bg-white">
                  <AlertDialogHeader>
                    <AlertDialogTitle>Share your QR code</AlertDialogTitle>
                    <AlertDialogDescription>
                      Scan to open your anonymous feedback page at @{username}.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <div className="flex justify-center py-2">
                    {qrDataUrl && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={qrDataUrl}
                        alt={`QR code for @${username}`}
                        className="size-56 border border-border bg-white p-2"
                      />
                    )}
                  </div>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Close</AlertDialogCancel>
                    <Button
                      nativeButton={false}
                      render={
                        <a
                          href={qrDataUrl}
                          download={`${username || 'feedback'}-qr.png`}
                        />
                      }
                      className="bg-primary font-semibold text-primary-foreground hover:bg-[#e5b712]"
                    >
                      <Download className="size-4" />
                      Download PNG
                    </Button>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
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

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative flex-1 sm:w-56 sm:flex-none">
              <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                type="text"
                placeholder="Search messages"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="h-9 bg-white pl-8 text-sm"
              />
            </div>
            <select
              aria-label="Filter and sort messages"
              value={filterMode}
              onChange={(e) =>
                setFilterMode(
                  e.target.value as 'newest' | 'oldest' | 'pinned' | 'unread'
                )
              }
              className="h-9 border border-input bg-white px-2.5 text-sm text-foreground outline-none focus:border-ring"
            >
              <option value="newest">Newest</option>
              <option value="oldest">Oldest</option>
              <option value="pinned">Pinned</option>
              <option value="unread">Unread</option>
            </select>
            {unreadCount > 0 && (
              <Button
                variant="outline"
                size="sm"
                onClick={handleMarkAllRead}
                disabled={isMarkingAll}
                className="h-9 border-foreground/20 bg-white px-3 text-foreground hover:bg-muted"
              >
                {isMarkingAll ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <Check className="size-4" />
                )}
                <span>Mark all read</span>
              </Button>
            )}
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
                onMessageUpdate={handleUpdateMessage}
              />
            ))}
          </div>
        ) : (
          <div className="border border-dashed border-foreground/20 bg-white px-6 py-14 text-center">
            <h3 className="text-base font-semibold text-foreground">
              {searchQuery
                ? 'No matching messages'
                : filterMode === 'pinned'
                  ? 'No pinned messages'
                  : filterMode === 'unread'
                    ? 'All caught up'
                    : 'No messages yet'}
            </h3>
            <p className="mx-auto mt-1.5 max-w-sm text-sm text-muted-foreground">
              {searchQuery
                ? 'Try a different keyword or clear the search box.'
                : filterMode === 'pinned'
                  ? 'Pin messages you want to keep near the top.'
                  : filterMode === 'unread'
                    ? 'No unread messages right now.'
                    : 'Share your link with friends or teammates to receive your first anonymous note.'}
            </p>
            {searchQuery || filterMode === 'pinned' || filterMode === 'unread' ? (
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setSearchQuery('');
                  setFilterMode('newest');
                }}
                className="mt-5 border-foreground/20 bg-white"
              >
                Show all messages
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
