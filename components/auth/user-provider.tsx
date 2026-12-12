te"use client";

import { createContext, use } from "react";
import type { ReactNode } from "react";
import type { UserWithRole } from "@/types";

/**
 * Shares the current user with Client Components (FF-15). A Server Component layout calls
 * getCurrentUser() without awaiting it and passes the promise here; consumers call
 * useCurrentUser() behind a <Suspense> boundary.
 */
const UserContext = createContext<Promise<UserWithRole | null> | null>(null);

export function UserProvider({
  userPromise,
  children,
}: {
  userPromise: Promise<UserWithRole | null>;
  children: ReactNode;
}) {
  return <UserContext value={userPromise}>{children}</UserContext>;
}

/** The signed-in user with their role, or null when signed out. */
export function useCurrentUser(): UserWithRole | null {
  const userPromise = use(UserContext);
  if (!userPromise) throw new Error("useCurrentUser must be used inside <UserProvider>.");
  return use(userPromise);
}
