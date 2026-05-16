"use client";

import * as React from "react";

export type ToastPayload = {
  id: string;
  title?: string;
  description?: string;
  variant?: "default" | "destructive";
};

const TOAST_DURATION = 4000;

let memoryToasts: ToastPayload[] = [];
const listeners = new Set<() => void>();

function notify() {
  listeners.forEach((l) => l());
}

export function toast(payload: Omit<ToastPayload, "id">) {
  const id = Math.random().toString(36).slice(2);
  const item: ToastPayload = { id, ...payload };
  memoryToasts = [item, ...memoryToasts].slice(0, 5);
  notify();
  setTimeout(() => {
    memoryToasts = memoryToasts.filter((t) => t.id !== id);
    notify();
  }, TOAST_DURATION);
  return id;
}

export function useToast() {
  const [, bump] = React.useReducer((n) => n + 1, 0);
  React.useEffect(() => {
    const fn = () => bump();
    listeners.add(fn);
    return () => {
      listeners.delete(fn);
    };
  }, [bump]);
  return { toasts: memoryToasts };
}
