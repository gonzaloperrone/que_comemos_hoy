"use client";

import Image from "next/image";
import { useState } from "react";

type AccountAvatarProps = { name: string; imageUrl?: string | null; size?: "sm" | "md" | "lg"; active?: boolean };
const sizeClasses = { sm: "h-7 w-7 text-[0.6rem]", md: "h-10 w-10 text-xs", lg: "h-12 w-12 text-sm" } as const;

export function getAccountInitials(name: string) {
  return name.trim().split(/\s+/).slice(0, 2).map((part) => part.charAt(0).toLocaleUpperCase("es-UY")).join("") || "Q";
}

export function AccountAvatar({ name, imageUrl, size = "md", active = false }: AccountAvatarProps) {
  const [failedImageUrl, setFailedImageUrl] = useState<string | null>(null);
  const validImageUrl = (() => {
    if (!imageUrl) return false;
    try { const url = new URL(imageUrl); return (url.protocol === "https:" || url.protocol === "http:") && failedImageUrl !== imageUrl; } catch { return false; }
  })();
  const classes = `inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-olive/10 font-extrabold text-olive ${sizeClasses[size]} ${active ? "ring-2 ring-terracotta ring-offset-1 ring-offset-surface" : ""}`;
  if (validImageUrl && imageUrl) return <span aria-label={`Foto de perfil de ${name}`} className={`relative ${classes}`} role="img"><Image alt="" className="object-cover" fill onError={() => setFailedImageUrl(imageUrl)} referrerPolicy="no-referrer" sizes="48px" src={imageUrl} unoptimized /></span>;
  return <span aria-label={`Avatar de ${name}: ${getAccountInitials(name)}`} className={classes} role="img">{getAccountInitials(name)}</span>;
}
