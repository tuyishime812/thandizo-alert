import React from "react";

const paths: Record<string, string> = {
  home: "M3 11l9-8 9 8v10h-6v-6H9v6H3z",
  map: "M12 22s7-6.5 7-12a7 7 0 10-14 0c0 5.5 7 12 7 12zM12 12a2 2 0 100-4 2 2 0 000 4",
  bell: "M6 9a6 6 0 0112 0c0 7 3 8 3 8H3s3-1 3-8M10 21h4",
  user: "M12 12a4 4 0 100-8 4 4 0 000 8M4 21c0-5 16-5 16 0",
  plus: "M9 3h6v6h6v6h-6v6H9v-6H3V9h6z",
  car: "M5 16h14v-4l-2-5H7l-2 5zM7 16v3M17 16v3M5 12h14",
  tool: "M14 7a4 4 0 015-4l-3 3 2 2 3-3a4 4 0 01-5 5l-8 9-3-3 9-8z",
  phone: "M7 2h10v20H7zM11 18h2",
  shield: "M12 3l8 3v6c0 5-8 9-8 9s-8-4-8-9V6z",
  file: "M6 3h9l4 4v14H6zM9 12h7M9 16h7",
  back: "M15 19l-7-7 7-7",
};

export function Icon({ name, size = 24 }: { name: string; size?: number }) {
  const d = paths[name] || paths.file;
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round" aria-hidden="true">
      <path d={d} />
    </svg>
  );
}
