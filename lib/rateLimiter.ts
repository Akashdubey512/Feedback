import { Ratelimit } from "@upstash/ratelimit";
import { redis } from "./redisConnect";

// Limiters for public, auth, and cost-bearing routes (sliding window keeps bursts smooth).
export const sendMessageLimiter = new Ratelimit({
    redis,
    limiter: Ratelimit.slidingWindow(3, "1 m"),
    prefix: "ratelimit:send-message",
});

export const suggestMessagesLimiter = new Ratelimit({
    redis,
    limiter: Ratelimit.slidingWindow(3, "1 m"),
    prefix: "ratelimit:suggest-messages",
});

export const verifyCodeLimiter = new Ratelimit({
    redis,
    limiter: Ratelimit.slidingWindow(5, "15 m"),
    prefix: "ratelimit:verify-code",
});

export const signInLimiter = new Ratelimit({
    redis,
    limiter: Ratelimit.slidingWindow(5, "15 m"),
    prefix: "ratelimit:sign-in",
});

export const signUpLimiter = new Ratelimit({
    redis,
    limiter: Ratelimit.slidingWindow(3, "15 m"),
    prefix: "ratelimit:sign-up",
});

export const checkUsernameLimiter = new Ratelimit({
    redis,
    limiter: Ratelimit.slidingWindow(30, "1 m"),
    prefix: "ratelimit:check-username",
});

export const resendCodeLimiter = new Ratelimit({
    redis,
    limiter: Ratelimit.slidingWindow(3, "15 m"),
    prefix: "ratelimit:resend-code",
});

export const forgotPasswordLimiter = new Ratelimit({
    redis,
    limiter: Ratelimit.slidingWindow(3, "15 m"),
    prefix: "ratelimit:forgot-password",
});

export const resetPasswordLimiter = new Ratelimit({
    redis,
    limiter: Ratelimit.slidingWindow(5, "15 m"),
    prefix: "ratelimit:reset-password",
});

type HeadersLike =
    | Headers
    | Record<string, string | string[] | undefined>
    | undefined;

function readHeader(headers: HeadersLike, name: string): string | undefined {
    if (!headers) return undefined;
    if (typeof (headers as Headers).get === "function") {
        return (headers as Headers).get(name) ?? undefined;
    }
    const raw = (headers as Record<string, string | string[] | undefined>)[
        name.toLowerCase()
    ];
    return Array.isArray(raw) ? raw[0] : raw;
}

/**
 * Extracts the client IP from standard proxy headers.
 * Uses only the first entry of `x-forwarded-for` so callers cannot spoof extra hops
 * to bypass rate limits. Behind a trusted reverse proxy (e.g. Vercel/Cloudflare),
 * that first hop is the real client IP; in local dev with no headers we fall back
 * to `127.0.0.1` instead of a generic `"unknown"` label.
 */
export function getClientIp(headers: HeadersLike): string {
    const forwardedFor = readHeader(headers, "x-forwarded-for");
    if (forwardedFor) {
        const firstIp = forwardedFor.split(",")[0]?.trim();
        if (firstIp) return firstIp;
    }

    const realIp = readHeader(headers, "x-real-ip")?.trim();
    if (realIp) return realIp;

    return "127.0.0.1";
}

interface RateLimitOptions {
    /**
     * When true, Redis errors reject the request (503 / blocked) instead of letting it through.
     * Use true on auth/OTP routes so a Redis outage cannot reopen brute-force windows.
     */
    failClosed?: boolean;
}

export interface RateLimitCheckResult {
    allowed: boolean;
    errorMessage?: string;
    retryAfterSeconds?: number;
    response: Response | null;
}

/**
 * Formats a retry duration in seconds into a concise human-readable string
 * (e.g. "45 seconds", "2 minutes", "1 minute 15 seconds").
 */
function formatRetryAfter(totalSeconds: number): string {
    if (totalSeconds < 60) {
        return `${totalSeconds} ${totalSeconds === 1 ? "second" : "seconds"}`;
    }

    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    const minuteLabel = `${minutes} ${minutes === 1 ? "minute" : "minutes"}`;

    if (seconds === 0) {
        return minuteLabel;
    }

    const secondLabel = `${seconds} ${seconds === 1 ? "second" : "seconds"}`;
    return `${minuteLabel} ${secondLabel}`;
}

/**
 * Shared rate-limit check that attaches standard Retry-After and X-RateLimit-* headers,
 * returns a human-readable retry window, and handles Redis outages cleanly.
 */
export async function checkRateLimit(
    limiter: Ratelimit,
    identifier: string,
    { failClosed = false }: RateLimitOptions = {}
): Promise<RateLimitCheckResult> {
    try {
        const { success, limit, remaining, reset } =
            await limiter.limit(identifier);

        if (success) {
            return { allowed: true, response: null };
        }

        const retryAfterSeconds = Math.max(
            1,
            Math.ceil((reset - Date.now()) / 1000)
        );
        const retryIn = formatRetryAfter(retryAfterSeconds);
        const message = `Too many requests. Please try again in ${retryIn}.`;

        return {
            allowed: false,
            errorMessage: message,
            retryAfterSeconds,
            response: Response.json(
                {
                    success: false,
                    message,
                    retryAfterSeconds,
                },
                {
                    status: 429,
                    headers: {
                        "Retry-After": retryAfterSeconds.toString(),
                        "X-RateLimit-Limit": limit.toString(),
                        "X-RateLimit-Remaining": remaining.toString(),
                        "X-RateLimit-Reset": reset.toString(),
                    },
                }
            ),
        };
    } catch (error) {
        console.error(
            `Rate limit check failed for key "${identifier}":`,error);

        if (failClosed) {
            const message =
                "Service temporarily unavailable. Please try again later.";
            return {
                allowed: false,
                errorMessage: message,
                response: Response.json(
                    {
                        success: false,
                        message,
                    },
                    { status: 503 }
                ),
            };
        }
        // Fail open on non-auth endpoints so a transient Redis outage doesn't break the app.
        return { allowed: true, response: null };
    }
}

/**
 * Convenience wrapper for Next.js Route Handlers that rate-limit by client IP.
 */
export async function enforceRateLimit(
    req: Request,
    limiter: Ratelimit,
    options?: RateLimitOptions
): Promise<Response | null> {
    const ip = getClientIp(req.headers);
    const { response } = await checkRateLimit(limiter, ip, options);
    return response;
}