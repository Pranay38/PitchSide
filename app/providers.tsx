"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/app/components/ui/sonner";
import { BackToTopButton } from "@/app/components/BackToTopButton";
import { CookieBanner } from "@/app/components/CookieBanner";
import { OfflineIndicator } from "@/app/components/OfflineIndicator";
import { ErrorBoundary } from "@/app/components/ErrorBoundary";
import { UserPreferencesProvider } from "@/app/hooks/useUserPreferences";
import { MobileBottomNav } from "@/app/components/MobileBottomNav";
import { useState, Suspense } from "react";
import { SessionProvider } from "next-auth/react";
import { ThemeProvider } from "next-themes";
import { GrowthAttribution } from "@/app/components/GrowthAttribution";

export function Providers({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 1000 * 60 * 5, // 5 minutes
            retry: 2,
          },
        },
      })
  );

  return (
    <ErrorBoundary>
      <SessionProvider>
        <ThemeProvider attribute="class" defaultTheme="system" enableSystem>
          <UserPreferencesProvider>
          <QueryClientProvider client={queryClient}>
            {/* Keep the content root ahead of client-only search-param boundaries.
                Streaming their fallbacks first can advance the hydration cursor. */}
            <div className="pb-16 sm:pb-0">{children}</div>
            <Suspense fallback={null}>
              <GrowthAttribution />
            </Suspense>
            <OfflineIndicator />
            <Suspense fallback={null}>
              <MobileBottomNav />
            </Suspense>
            <Toaster />
            <BackToTopButton />
            <CookieBanner />
          </QueryClientProvider>
        </UserPreferencesProvider>
        </ThemeProvider>
      </SessionProvider>
    </ErrorBoundary>
  );
}
