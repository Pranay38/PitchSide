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
            {/* Keep the skip target in the stable shell while route chunks stream. */}
            <div id="main-content" tabIndex={-1} className="outline-none pb-16 sm:pb-0">
              <Suspense fallback={null}>{children}</Suspense>
            </div>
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
