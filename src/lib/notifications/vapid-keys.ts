/**
 * VAPID public key for client-side web push registration
 * VAPID keys are free to generate — see .env.example for instructions
 */

export const VAPID_PUBLIC_KEY = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ?? "";
