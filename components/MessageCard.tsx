'use client';

import React, { useState } from 'react';
import axios, { AxiosError } from 'axios';
import dayjs from 'dayjs';
import { Check, Mail, Pin, Trash2 } from 'lucide-react';
import { message } from '@/model/user';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { Button } from './ui/button';
import { ApiResponse } from '@/types/ApiResponse';
import { toast } from './ui/toast';

type MessageCardProps = {
  message: message;
  onMessageDelete: (messageId: string) => void;
  onMessageUpdate: (
    messageId: string,
    updates: { isRead?: boolean; isPinned?: boolean }
  ) => void;
};

export function MessageCard({
  message,
  onMessageDelete,
  onMessageUpdate,
}: MessageCardProps) {
  const [isUpdating, setIsUpdating] = useState(false);
  const isRead = Boolean(message.isRead);
  const isPinned = Boolean(message.isPinned);

  const handleUpdate = async (updates: {
    isRead?: boolean;
    isPinned?: boolean;
  }) => {
    if (isUpdating) return;
    setIsUpdating(true);
    try {
      await axios.patch<ApiResponse>(
        `/api/update-message/${message._id}`,
        updates
      );
      onMessageUpdate(message._id.toString(), updates);
    } catch (error) {
      const axiosError = error as AxiosError<ApiResponse>;
      toast.add({
        title: 'Error',
        description:
          axiosError.response?.data.message ?? 'Failed to update message',
        type: 'error',
      });
    } finally {
      setIsUpdating(false);
    }
  };

  const handleDeleteConfirm = async () => {
    try {
      const response = await axios.delete<ApiResponse>(
        `/api/delete-message/${message._id}`
      );
      toast.add({
        title: response.data.message,
        type: 'info',
      });
      onMessageDelete(message._id.toString());
    } catch (error) {
      const axiosError = error as AxiosError<ApiResponse>;
      toast.add({
        title: 'Error',
        description:
          axiosError.response?.data.message ?? 'Failed to delete message',
        type: 'error',
      });
    }
  };

  return (
    <article
      className={`flex flex-col justify-between border border-border border-l-2 bg-white p-5 transition-colors hover:border-foreground/20 ${
        isPinned
          ? 'border-l-foreground'
          : !isRead
            ? 'border-l-primary'
            : 'border-l-transparent hover:border-l-primary'
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <p
          className={`min-w-0 break-words text-[15px] leading-relaxed ${
            isRead ? 'text-foreground/80' : 'text-foreground'
          }`}
        >
          {message.content}
        </p>

        <div className="flex shrink-0 items-center gap-0.5">
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            disabled={isUpdating}
            onClick={() => handleUpdate({ isPinned: !isPinned })}
            aria-label={isPinned ? 'Unpin message' : 'Pin message'}
            title={isPinned ? 'Unpin message' : 'Pin message'}
            className={
              isPinned
                ? 'bg-accent text-foreground hover:bg-accent/80'
                : 'text-muted-foreground hover:text-foreground'
            }
          >
            <Pin className="size-4" />
          </Button>

          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            disabled={isUpdating}
            onClick={() => handleUpdate({ isRead: !isRead })}
            aria-label={isRead ? 'Mark as unread' : 'Mark as read'}
            title={isRead ? 'Mark as unread' : 'Mark as read'}
            className="text-muted-foreground hover:text-foreground"
          >
            {isRead ? (
              <Mail className="size-4" />
            ) : (
              <Check className="size-4" />
            )}
          </Button>

          <AlertDialog>
            <AlertDialogTrigger
              render={
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label="Delete message"
                  className="text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                />
              }
            >
              <Trash2 className="size-4" />
            </AlertDialogTrigger>
            <AlertDialogContent className="bg-white">
              <AlertDialogHeader>
                <AlertDialogTitle>Delete this message?</AlertDialogTitle>
                <AlertDialogDescription>
                  This action cannot be undone. This message will be permanently
                  removed from your inbox.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancel</AlertDialogCancel>
                <AlertDialogAction
                  variant="destructive"
                  onClick={handleDeleteConfirm}
                >
                  Delete
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      </div>

      <div className="mt-5 flex items-center justify-between gap-2 border-t border-border pt-3 text-xs text-muted-foreground">
        <span>{dayjs(message.creatdAt).format('MMM D, YYYY · h:mm A')}</span>
        <div className="flex items-center gap-1.5">
          {isPinned && (
            <span className="bg-muted px-1.5 py-0.5 text-[10px] font-semibold tracking-wide text-foreground uppercase">
              Pinned
            </span>
          )}
          {!isRead && (
            <span className="bg-primary px-1.5 py-0.5 text-[10px] font-semibold tracking-wide text-primary-foreground uppercase">
              New
            </span>
          )}
        </div>
      </div>
    </article>
  );
}
