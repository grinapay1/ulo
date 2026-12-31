import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function initials(name: string) {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

export function toPublicUser<
  T extends { passwordHash?: string; inviteTokenHash?: string | null },
>(user: T) {
  const { passwordHash: _passwordHash, inviteTokenHash: _inviteTokenHash, ...rest } = user;
  void _passwordHash;
  void _inviteTokenHash;
  return rest;
}
