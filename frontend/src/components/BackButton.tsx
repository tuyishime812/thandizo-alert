"use client";

import { useRouter } from "next/navigation";
import { Icon } from "./icons";

export default function BackButton({ fallback = "/home", label = "Back" }: { fallback?: string; label?: string }) {
  const router = useRouter();
  const onClick = () => {
    // If there is history, go back; otherwise go to fallback.
    if (typeof window !== "undefined" && window.history.length > 1) {
      router.back();
    } else {
      router.push(fallback);
    }
  };
  return (
    <button type="button" className="back-btn" onClick={onClick} aria-label={label}>
      <Icon name="back" size={20} />
      <span>{label}</span>
    </button>
  );
}
