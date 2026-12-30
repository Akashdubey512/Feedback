'use client';

import React from 'react';
import axios, { AxiosError } from 'axios';
import dayjs from 'dayjs';
import { Trash2 } from 'lucide-react';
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
};

export function MessageCard({ message, onMessageDelete }: MessageCardProps) {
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
    <article className="flex flex-col justify-between border border-border border-l-2 border-l-transparent bg-white p-5 transition-colors hover:border-foreground/20 hover:border-l-primary">
      <div className="flex items-start justify-between gap-4">
        <p className="min-w-0 break-words text-[15px] leading-relaxed text-foreground">
          {message.content}
        </p>

        <AlertDialog>
          {/* FIX: Use Base UI `render` prop instead of nesting <Button> inside <AlertDialogTrigger>,
              which caused invalid `<button>` inside `<button>` HTML and React hydration errors */}
          <AlertDialogTrigger
            render={
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label="Delete message"
                className="shrink-0 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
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

      <div className="mt-5 border-t border-border pt-3 text-xs text-muted-foreground">
        {dayjs(message.creatdAt).format('MMM D, YYYY · h:mm A')}
      </div>
    </article>
  );
}
