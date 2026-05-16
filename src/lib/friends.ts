/** Postgres stores friendships with user_low < user_high (UUID string compare matches DB). */
export function friendshipPair(a: string, b: string): { user_low: string; user_high: string } {
  return a < b ? { user_low: a, user_high: b } : { user_low: b, user_high: a };
}

export type FriendRelationship =
  | "self"
  | "friends"
  | "pending_out"
  | "pending_in"
  | "declined"
  | "none";
