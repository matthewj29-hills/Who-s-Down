/**
 * Notification Preferences UI
 * Allows users to toggle individual notification types and channels
 * Manages push subscription and browser permission requests
 */

"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Loader2 } from "lucide-react";
import { VAPID_PUBLIC_KEY } from "@/lib/notifications/vapid-keys";

/**
 * Convert VAPID public key from base64 to Uint8Array for push subscription
 */
function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/\-/g, "+").replace(/_/g, "/");
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

interface Preferences {
  user_id: string;
  email_enabled: boolean;
  push_enabled: boolean;
  friend_request_received_email: boolean;
  friend_request_received_push: boolean;
  friend_request_accepted_email: boolean;
  friend_request_accepted_push: boolean;
  event_invite_received_email: boolean;
  event_invite_received_push: boolean;
  lobby_invite_received_email: boolean;
  lobby_invite_received_push: boolean;
  event_starting_soon_email: boolean;
  event_starting_soon_push: boolean;
  lobby_starting_soon_email: boolean;
  lobby_starting_soon_push: boolean;
  comment_on_your_post_email: boolean;
  comment_on_your_post_push: boolean;
  comment_on_your_event_email: boolean;
  comment_on_your_event_push: boolean;
}

const NOTIFICATION_TYPES = [
  {
    id: "friend_request_received",
    label: "Friend Request",
    description: "Someone sent you a friend request",
  },
  {
    id: "friend_request_accepted",
    label: "Friend Request Accepted",
    description: "Your friend request was accepted",
  },
  {
    id: "event_invite_received",
    label: "Event Invite",
    description: "You were invited to an event",
  },
  {
    id: "lobby_invite_received",
    label: "Lobby Invite",
    description: "You were invited to a live lobby",
  },
  {
    id: "event_starting_soon",
    label: "Event Starting Soon",
    description: "An event you RSVP'd to starts in 10 minutes",
  },
  {
    id: "lobby_starting_soon",
    label: "Lobby Starting Soon",
    description: "A lobby you joined starts in 10 minutes",
  },
  {
    id: "comment_on_your_post",
    label: "Post Comment",
    description: "Someone commented on your feed post",
  },
  {
    id: "comment_on_your_event",
    label: "Event Comment",
    description: "Someone commented on your event",
  },
];

export function NotificationPreferences() {
  const [preferences, setPreferences] = useState<Preferences | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [enablePushLoading, setEnablePushLoading] = useState(false);
  const [pushSupported, setPushSupported] = useState(false);

  useEffect(() => {
    // Check if browser supports push notifications
    const supported = "serviceWorker" in navigator && "PushManager" in window;
    setPushSupported(supported && !!VAPID_PUBLIC_KEY);

    // Fetch user's notification preferences
    fetchPreferences();
  }, []);

  async function fetchPreferences() {
    try {
      setLoading(true);
      const response = await fetch("/api/notifications/preferences");
      if (!response.ok) throw new Error("Failed to fetch");
      const data = await response.json();
      setPreferences(data);
    } catch (error) {
      console.error("Error fetching preferences:", error);
    } finally {
      setLoading(false);
    }
  }

  async function savePreferences() {
    if (!preferences) return;
    try {
      setSaving(true);
      const response = await fetch("/api/notifications/preferences", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(preferences),
      });
      if (!response.ok) throw new Error("Failed to save");
    } catch (error) {
      console.error("Error saving preferences:", error);
    } finally {
      setSaving(false);
    }
  }

  async function enablePushNotifications() {
    try {
      setEnablePushLoading(true);

      // Request browser permission
      const permission = await Notification.requestPermission();
      if (permission !== "granted") {
        console.log("Push notification permission denied");
        return;
      }

      // Get service worker registration
      const registration = await navigator.serviceWorker.ready;

      // Subscribe to push notifications
      const subscription = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(VAPID_PUBLIC_KEY),
      });

      // Send subscription to server
      await fetch("/api/push/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          subscription: subscription.toJSON(),
          userAgent: navigator.userAgent,
        }),
      });

      // Update preferences
      if (preferences) {
        setPreferences({ ...preferences, push_enabled: true });
        await savePreferences();
      }
    } catch (error) {
      console.error("Error enabling push notifications:", error);
    } finally {
      setEnablePushLoading(false);
    }
  }

  function handlePreferenceChange(field: keyof Preferences, value: boolean) {
    if (preferences) {
      setPreferences({ ...preferences, [field]: value });
    }
  }

  if (loading) {
    return (
      <Card>
        <CardContent className="pt-6">
          <div className="flex items-center justify-center">
            <Loader2 className="h-4 w-4 animate-spin" />
          </div>
        </CardContent>
      </Card>
    );
  }

  if (!preferences) {
    return null;
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Notifications</CardTitle>
        <CardDescription>Choose how you want to be notified about activity</CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Push Setup */}
        {pushSupported && !preferences.push_enabled && (
          <div className="flex items-center justify-between p-3 bg-muted rounded-lg border">
            <div>
              <p className="font-medium text-sm">Enable Push Notifications</p>
              <p className="text-xs text-muted-foreground">
                Get real-time notifications on your device
              </p>
            </div>
            <Button
              size="sm"
              onClick={enablePushNotifications}
              disabled={enablePushLoading}
              variant="default"
            >
              {enablePushLoading ? (
                <>
                  <Loader2 className="h-3 w-3 mr-2 animate-spin" />
                  Enabling...
                </>
              ) : (
                "Enable"
              )}
            </Button>
          </div>
        )}

        {/* Global Toggles */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <Label className="font-medium">Email Notifications</Label>
            <Switch
              checked={preferences.email_enabled}
              onCheckedChange={(value) => handlePreferenceChange("email_enabled", value)}
            />
          </div>
          {pushSupported && (
            <div className="flex items-center justify-between">
              <Label className="font-medium">Push Notifications</Label>
              <Switch checked={preferences.push_enabled} disabled />
            </div>
          )}
        </div>

        {/* Per-Event Toggles */}
        <div className="space-y-4">
          <h3 className="text-sm font-semibold">Notification Types</h3>
          <div className="space-y-3">
            {NOTIFICATION_TYPES.map(({ id, label, description }) => (
              <div key={id} className="space-y-2">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-sm font-medium">{label}</p>
                    <p className="text-xs text-muted-foreground">{description}</p>
                  </div>
                </div>
                <div className="flex gap-4 ml-4">
                  <div className="flex items-center gap-2">
                    <Switch
                      checked={(preferences as any)[`${id}_email`]}
                      onCheckedChange={(value) =>
                        handlePreferenceChange(`${id}_email` as keyof Preferences, value)
                      }
                      disabled={!preferences.email_enabled}
                    />
                    <span className="text-xs text-muted-foreground">Email</span>
                  </div>
                  {pushSupported && (
                    <div className="flex items-center gap-2">
                      <Switch
                        checked={(preferences as any)[`${id}_push`]}
                        onCheckedChange={(value) =>
                          handlePreferenceChange(`${id}_push` as keyof Preferences, value)
                        }
                        disabled={!preferences.push_enabled}
                      />
                      <span className="text-xs text-muted-foreground">Push</span>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Save Button */}
        <Button onClick={savePreferences} disabled={saving} className="w-full">
          {saving ? (
            <>
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              Saving...
            </>
          ) : (
            "Save Preferences"
          )}
        </Button>
      </CardContent>
    </Card>
  );
}
