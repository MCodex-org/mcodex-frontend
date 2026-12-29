import { clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs) {
  return twMerge(clsx(inputs));
}

export function tagHue(id) {
  return (165 + (id - 1) * 251) % 360;
}
