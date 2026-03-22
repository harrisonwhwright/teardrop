import { NextResponse } from 'next/server';

// Simple in-memory rate limiter for edge runtime
// Tracks requests per IP for API-like routes
const rateLimitMap = new Map();

function rateLimit(ip, limit = 60, windowMs = 60000) {
  const now = Date.now();
  const key = ip;
  const entry = rateLimitMap.get(key);

  if (!entry || now - entry.start > windowMs) {
    rateLimitMap.set(key, { start: now, count: 1 });
    return { limited: false, remaining: limit - 1 };
  }

  entry.count++;
  if (entry.count > limit) {
    return { limited: true, remaining: 0 };
  }
  return { limited: false, remaining: limit - entry.count };
}

// Clean up old entries every 5 minutes
let lastCleanup = Date.now();
function cleanup() {
  const now = Date.now();
  if (now - lastCleanup < 300000) return;
  lastCleanup = now;
  for (const [key, entry] of rateLimitMap) {
    if (now - entry.start > 120000) rateLimitMap.delete(key);
  }
}

export function middleware(request) {
  cleanup();

  // Vercel sets x-real-ip reliably; x-forwarded-for can be spoofed by clients
  const ip = request.ip ||
             request.headers.get('x-real-ip') ||
             request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
             'unknown';

  const { pathname } = request.nextUrl;

  // Rate limit auth callback more aggressively (prevent signup spam)
  if (pathname.startsWith('/auth/callback')) {
    const { limited } = rateLimit(`auth:${ip}`, 10, 60000);
    if (limited) {
      return new NextResponse('Too many requests. Please try again later.', { status: 429 });
    }
  }

  // Rate limit API-heavy pages (these make Supabase calls)
  if (pathname.startsWith('/feed') || pathname.startsWith('/friends') || pathname.startsWith('/log')) {
    const { limited } = rateLimit(`page:${ip}`, 120, 60000);
    if (limited) {
      return new NextResponse('Too many requests. Please slow down.', { status: 429 });
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/auth/callback', '/feed/:path*', '/friends/:path*', '/log/:path*'],
};
