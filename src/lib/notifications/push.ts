/**
 * Web push notification service using web-push npm package and VAPID keys
 * Gracefully degrades if VAPID keys are not configured
 */

interface PushPayload {
  title: string;
  body: string;
  url?: string;
}

interface PushSubscriptionObject {
  endpoint: string;
  keys: {
    p256dh: string;
    auth: string;
  };
}

interface PushResult {
  success: boolean;
  error?: string;
}

export async function sendPushNotification(
  subscription: PushSubscriptionObject,
  payload: PushPayload
): Promise<PushResult> {
  const vapidPublicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  const vapidPrivateKey = process.env.VAPID_PRIVATE_KEY;
  const vapidEmail = process.env.VAPID_EMAIL;

  // Graceful degradation: if VAPID keys missing, skip silently
  if (!vapidPublicKey || !vapidPrivateKey || !vapidEmail) {
    if (process.env.NODE_ENV === "development") {
      console.log("⚠️ VAPID keys not configured — web push disabled");
    }
    return { success: true };
  }

  try {
    // Dynamically import web-push only if VAPID keys exist
    const webpush = await import("web-push");

    webpush.setVapidDetails(vapidEmail, vapidPublicKey, vapidPrivateKey);

    const notificationPayload = JSON.stringify({
      title: payload.title,
      body: payload.body,
      url: payload.url || "/home",
    });

    await webpush.sendNotification(subscription, notificationPayload);

    return { success: true };
  } catch (error) {
    console.error("Error sending push notification:", error);
    return { success: false, error: String(error) };
  }
}
