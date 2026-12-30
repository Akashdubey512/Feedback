'use client';

import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import Autoplay from 'embla-carousel-autoplay';
import messages from '@/messages.json';
import { Button } from '@/components/ui/button';
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
} from '@/components/ui/carousel';

const steps = [
  {
    number: '01',
    title: 'Claim your link',
    body: 'Pick a short username and get a clean public page at /u/yourname.',
  },
  {
    number: '02',
    title: 'Share it anywhere',
    body: 'Add it to your bio, portfolio, or team chat. Anyone can write without signing up.',
  },
  {
    number: '03',
    title: 'Read on your terms',
    body: 'Review messages in a private inbox, pause submissions anytime, and delete notes in one click.',
  },
];

export default function Home() {
  return (
    <div className="flex flex-1 flex-col">
      <main className="flex-1">
        {/* Editorial Hero */}
        <section className="mx-auto max-w-6xl px-4 pt-16 pb-16 sm:px-6 md:pt-24 md:pb-24">
          <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12 lg:gap-16">
            <div className="lg:col-span-7">
              <p className="mb-5 text-xs font-semibold tracking-[0.14em] text-muted-foreground uppercase">
                Anonymous feedback inbox
              </p>

              <h1 className="text-4xl leading-[1.08] font-bold tracking-tight text-foreground sm:text-5xl md:text-6xl">
                Ask anything.
                <br />
                Hear{' '}
                <span className="inline-block bg-primary px-2 pb-1 text-primary-foreground">
                  honest
                </span>{' '}
                answers.
              </h1>

              <p className="mt-6 max-w-xl text-base leading-relaxed text-muted-foreground sm:text-lg">
                True Feedback gives you a single shareable link where friends,
                teammates, or readers can send candid notes — without creating
                an account or revealing their name.
              </p>

              <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
                <Button
                  size="lg"
                  nativeButton={false}
                  render={<Link href="/sign-up" />}
                  className="h-11 bg-foreground px-6 text-sm font-semibold text-white hover:bg-foreground/90"
                >
                  Get your free link
                  <ArrowRight className="size-4" />
                </Button>
                <Button
                  variant="outline"
                  size="lg"
                  nativeButton={false}
                  render={<Link href="/sign-in" />}
                  className="h-11 border-foreground/20 bg-white px-6 text-sm font-medium text-foreground hover:bg-muted"
                >
                  Sign in to inbox
                </Button>
              </div>
            </div>

            {/* Clean Correspondence Preview */}
            <div className="lg:col-span-5">
              <div className="border border-border bg-white">
                <div className="flex items-center justify-between border-b border-border border-t-4 border-t-primary px-5 py-3">
                  <span className="text-xs font-semibold tracking-wider text-foreground uppercase">
                    Recent notes
                  </span>
                  <span className="font-mono text-xs text-muted-foreground">
                    /u/you
                  </span>
                </div>

                <div className="px-5 py-6">
                  <Carousel
                    plugins={[Autoplay({ delay: 3800, stopOnInteraction: true })]}
                    opts={{ loop: true }}
                    className="w-full"
                  >
                    <CarouselContent>
                      {messages.map((message, index) => (
                        <CarouselItem key={index}>
                          <blockquote className="space-y-4">
                            <p className="text-lg leading-relaxed font-medium text-foreground">
                              &ldquo;{message.content}&rdquo;
                            </p>
                            <footer className="flex items-center justify-between border-t border-border pt-3 text-xs text-muted-foreground">
                              <span className="font-medium text-foreground/80">
                                {message.title}
                              </span>
                              <span>{message.received}</span>
                            </footer>
                          </blockquote>
                        </CarouselItem>
                      ))}
                    </CarouselContent>
                    <div className="mt-5 flex items-center justify-end gap-2">
                      <CarouselPrevious className="static translate-y-0 border-border bg-white text-foreground hover:bg-accent" />
                      <CarouselNext className="static translate-y-0 border-border bg-white text-foreground hover:bg-accent" />
                    </div>
                  </Carousel>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* How it works — clean typographic 3-column strip */}
        <section className="border-t border-border bg-white">
          <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 md:py-20">
            <div className="mb-10 flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
              <h2 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
                Built to stay simple
              </h2>
              <p className="text-sm text-muted-foreground">
                No feeds, no likes, no clutter.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-8 md:grid-cols-3 md:gap-10">
              {steps.map((step) => (
                <div
                  key={step.number}
                  className="border-t-2 border-foreground/15 pt-5 transition-colors hover:border-primary"
                >
                  <span className="font-mono text-xs font-semibold text-foreground/60">
                    {step.number}
                  </span>
                  <h3 className="mt-2 text-lg font-semibold text-foreground">
                    {step.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                    {step.body}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Clean yellow closing band */}
        <section className="border-t border-border bg-primary">
          <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-6 px-4 py-14 sm:flex-row sm:items-center sm:px-6">
            <div>
              <h2 className="text-2xl font-bold tracking-tight text-primary-foreground sm:text-3xl">
                Ready for honest feedback?
              </h2>
              <p className="mt-1.5 text-sm text-primary-foreground/80">
                Set up your personal link in less than a minute.
              </p>
            </div>
            <Button
              size="lg"
              nativeButton={false}
              render={<Link href="/sign-up" />}
              className="h-11 bg-foreground px-6 text-sm font-semibold text-white hover:bg-foreground/90"
            >
              Create your account
              <ArrowRight className="size-4" />
            </Button>
          </div>
        </section>
      </main>

      <footer className="border-t border-border bg-white py-6 text-xs text-muted-foreground">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-4 sm:flex-row sm:px-6">
          <span>© 2026 True Feedback</span>
          <div className="flex items-center gap-5">
            <Link href="/sign-in" className="hover:text-foreground">
              Sign in
            </Link>
            <Link href="/sign-up" className="hover:text-foreground">
              Sign up
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
