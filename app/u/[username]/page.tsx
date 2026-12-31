import { Suspense } from 'react';
import type { Metadata } from 'next';
import { dbConnect } from '@/lib/dbConnect';
import UserModel from '@/model/user';
import { SendMessageClient } from './SendMessageClient';

type PageProps = {
  params: Promise<{ username: string }>;
};

async function getProfileStatus(username: string) {
  try {
    await dbConnect();
    const user = await UserModel.findOne({ username })
      .select('username isAcceptingMessages')
      .lean();

    if (!user) {
      return { exists: false, isAcceptingMessages: false };
    }
    return {
      exists: true,
      isAcceptingMessages: Boolean(user.isAcceptingMessages),
    };
  } catch (error) {
    console.error('Error checking profile status:', error);
    // Keep the page usable if DB is briefly unreachable; send-message enforces on submit.
    return { exists: true, isAcceptingMessages: true };
  }
}

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { username } = await params;
  const decoded = decodeURIComponent(username);
  return {
    title: `Write to @${decoded} — True Feedback`,
    description: `Send an honest, anonymous note to @${decoded} on True Feedback.`,
  };
}

async function ProfileLoader({ params }: PageProps) {
  const { username } = await params;
  const decoded = decodeURIComponent(username);
  const { exists, isAcceptingMessages } = await getProfileStatus(decoded);

  return (
    <SendMessageClient
      username={decoded}
      exists={exists}
      isAcceptingMessages={isAcceptingMessages}
    />
  );
}

export default function SendMessagePage({ params }: PageProps) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-background text-sm text-muted-foreground">
          Loading profile...
        </div>
      }
    >
      <ProfileLoader params={params} />
    </Suspense>
  );
}
