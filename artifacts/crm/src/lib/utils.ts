import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatDate(date: string | Date): string {
  return new Date(date).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

export function formatRelativeTime(date: string | Date): string {
  const d = new Date(date);
  const now = new Date();
  const diff = now.getTime() - d.getTime();
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  if (days === 0) return "Today";
  if (days === 1) return "Yesterday";
  if (days < 7) return `${days} days ago`;
  if (days < 30) return `${Math.floor(days / 7)} weeks ago`;
  if (days < 365) return `${Math.floor(days / 30)} months ago`;
  return `${Math.floor(days / 365)} years ago`;
}

export function getInitials(name: string): string {
  return name.split(" ").map(n => n[0]).slice(0, 2).join("").toUpperCase();
}

export function getCategoryColor(category: string | null | undefined): string {
  const map: Record<string, string> = {
    professional: "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300",
    personal: "bg-rose-100 text-rose-700 dark:bg-rose-900/30 dark:text-rose-300",
    conference: "bg-violet-100 text-violet-700 dark:bg-violet-900/30 dark:text-violet-300",
    travel: "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300",
    other: "bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400",
  };
  return map[category ?? ""] || map.other;
}

export const CATEGORIES = ["professional", "personal", "conference", "travel", "other"];
export const INTERACTION_TYPES = ["meeting", "call", "email", "coffee", "conference", "event", "travel"];

