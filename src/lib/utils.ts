import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/** "Backend Developer — APIs" as "Backend Developer, APIs", for running text. */
export function commaDash(text: string, locale: "en" | "ar"): string {
  return text.replaceAll(" — ", locale === "ar" ? "، " : ", ");
}

/** Arabic joins "بـ" or "الـ" to the next word: "بـ Laravel" must not break between two lines. */
export function keepJoined<T>(text: T): T {
  if (Array.isArray(text)) return text.map(keepJoined) as T;
  return (typeof text === "string" ? text.replaceAll("ـ ", "ـ\u00a0") : text) as T;
}

/** Puts values into a dictionary text such as "{number} of {count}". */
export function fill(text: string, values: Record<string, string | number>): string {
  return text.replace(/\{(\w+)\}/g, (_, key: string) => String(values[key]));
}
