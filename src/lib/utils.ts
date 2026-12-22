import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/** "Backend Developer — APIs" as "Backend Developer, APIs", for running text. */
export function commaDash(text: string, locale: "en" | "ar"): string {
  return text.replaceAll(" — ", locale === "ar" ? "، " : ", ");
}

/** Puts values into a dictionary text such as "{number} of {count}". */
export function fill(text: string, values: Record<string, string | number>): string {
  return text.replace(/\{(\w+)\}/g, (_, key: string) => String(values[key]));
}
