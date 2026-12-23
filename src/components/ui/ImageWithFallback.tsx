"use client";

import Image, { type ImageProps } from "next/image";
import { useState } from "react";

type ImageWithFallbackProps = Omit<ImageProps, "onError">;

export function ImageWithFallback(props: ImageWithFallbackProps) {
  const [failedSource, setFailedSource] = useState<string | null>(null);
  const [loadedSource, setLoadedSource] = useState<string | null>(null);
  const { alt, className, src } = props;
  const { onLoad, ...imageProps } = props;
  const sourceKey = typeof src === "string" ? src : "src" in src ? src.src : "static-image";
  const showFallback = failedSource === sourceKey;
  const isLoaded = loadedSource === sourceKey;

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

  return <>
    {props.fill && !isLoaded && <span aria-hidden="true" className="absolute inset-0 z-0 overflow-hidden bg-muted motion-reduce:animate-none"><span className="absolute inset-y-0 -left-1/2 w-1/2 bg-gradient-to-r from-transparent via-sage-surface/70 to-transparent motion-safe:animate-[image-shimmer_1.5s_ease-in-out_infinite]" /></span>}
    <Image {...imageProps} alt={alt} className={`${className ?? ""} ${props.fill ? `transition-opacity duration-200 motion-reduce:transition-none ${isLoaded ? "opacity-100" : "opacity-0"}` : ""}`} onError={() => setFailedSource(sourceKey)} onLoad={(event) => { setLoadedSource(sourceKey); onLoad?.(event); }} />
  </>;
}
