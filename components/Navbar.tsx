'use client';

import React from 'react';
import Link from 'next/link';
import { useSession, signOut } from 'next-auth/react';
import { User } from 'next-auth';
import { Button } from './ui/button';

function Navbar() {
  const { data: session } = useSession();
  const user = session?.user as User | undefined;
  const displayName = user?.username || user?.email?.split('@')[0] || '';

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-white">
      <nav className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        <Link
          href={session ? '/dashboard' : '/'}
          className="flex items-center gap-2.5 text-[15px] font-semibold tracking-tight text-foreground"
        >
          <span className="flex size-8 items-center justify-center rounded-sm bg-primary text-xs font-extrabold tracking-tight text-primary-foreground">
            TF
          </span>
          <span>True Feedback</span>
        </Link>

        <div className="flex items-center gap-3 sm:gap-5">
          {session ? (
            <>
              <Link
                href="/dashboard"
                className="text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
              >
                Inbox
              </Link>
              {user?.username && (
                <Link
                  href={`/u/${user.username}`}
                  className="hidden text-sm font-medium text-muted-foreground transition-colors hover:text-foreground sm:inline"
                >
                  @{displayName}
                </Link>
              )}
              <Button
                onClick={() => signOut({ callbackUrl: '/' })}
                variant="outline"
                size="sm"
                className="border-foreground/20 bg-white font-medium text-foreground hover:bg-muted"
              >
                Sign out
              </Button>
            </>
          ) : (
            <>
              <Link
                href="/sign-in"
                className="text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
              >
                Sign in
              </Link>
              <Button
                size="sm"
                nativeButton={false}
                render={<Link href="/sign-up" />}
                className="bg-primary font-semibold text-primary-foreground hover:bg-[#e5b712]"
              >
                Create account
              </Button>
            </>
          )}
        </div>
      </nav>
    </header>
  );
}

export default Navbar;