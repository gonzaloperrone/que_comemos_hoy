"use client";

import Image, { type ImageProps } from "next/image";
import { useState } from "react";

type ImageWithFallbackProps = Omit<ImageProps, "onError">;

export function ImageWithFallback(props: ImageWithFallbackProps) {
  const [failedSource, setFailedSource] = useState<string | null>(null);
  const { alt, className, src } = props;
  const sourceKey = typeof src === "string" ? src : "src" in src ? src.src : "static-image";
  const showFallback = failedSource === sourceKey;

  if (showFallback) {
    return (
      <div
        aria-label={alt || "Ilustración gastronómica de muestra"}
        className={`${props.fill ? "absolute inset-0 h-full w-full" : ""} flex items-center justify-center overflow-hidden bg-cream text-olive ${className ?? ""}`}
        role="img"
        style={props.style}
      >
        <svg aria-hidden="true" className="h-16 w-16 text-terracotta/75" fill="none" viewBox="0 0 64 64">
          <path d="M12 35h40c-2 12-9 18-20 18S14 47 12 35Z" fill="currentColor" opacity=".22" />
          <path d="M12 35h40M19 28c-2-4 2-5 0-9m13 9c-2-4 2-5 0-9m13 9c-2-4 2-5 0-9" stroke="currentColor" strokeLinecap="round" strokeWidth="3" />
          <circle cx="22" cy="33" r="2" fill="currentColor" />
          <circle cx="42" cy="33" r="2" fill="currentColor" />
        </svg>
      </div>
    );
  }

  return <Image {...props} alt={alt} onError={() => setFailedSource(sourceKey)} />;
}
