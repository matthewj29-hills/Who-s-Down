/**
 * Service Worker Registration Component
 * Registers the service worker for push notifications on mount
 * This component renders invisible and should be added to the app layout
 */

"use client";

import { useEffect } from "react";

export function PushSetup() {
  useEffect(() => {
    // Register service worker for push notifications
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker
        .register("/sw.js", { scope: "/" })
        .catch((error) => {
          console.error("Service Worker registration failed:", error);
        });
    }
  }, []);

  return null; // Invisible component
}
