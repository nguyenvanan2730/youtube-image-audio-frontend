"use client";

import { useEffect, useState } from "react";

const isMockingEnabled =
  process.env.NEXT_PUBLIC_USE_MOCKS === "true" ||
  (process.env.NODE_ENV === "development" &&
    process.env.NEXT_PUBLIC_USE_MOCKS !== "false");

export function MSWInit({ children }: { children: React.ReactNode }) {
  const [isReady, setIsReady] = useState(!isMockingEnabled);

  useEffect(() => {
    if (isMockingEnabled && typeof window !== "undefined") {
      import("./browser").then(({ worker }) => {
        worker
          .start({
            onUnhandledRequest: "bypass",
            serviceWorker: {
              // MSW 1.x options
              url: "/mockServiceWorker.js",
            },
          })
          .then(() => {
            console.log(
              "[MSW] Mock Service Worker started - API calls will be intercepted"
            );
            setIsReady(true);
          })
          .catch((error) => {
            console.error("[MSW] Failed to start Mock Service Worker:", error);
            // Still set ready to true to not block the app
            setIsReady(true);
          });
      });
    }
  }, []);

  if (!isReady) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-muted-foreground">Initializing mock service...</p>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
