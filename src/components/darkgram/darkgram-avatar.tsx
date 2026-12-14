import { cn } from "@/lib/utils";
import type { DarkgramProfile } from "@/lib/darkgram-types";

const SIZES = {
  xs: "size-7 text-xs",
  sm: "size-9 text-sm",
  md: "size-11 text-base",
  lg: "size-20 text-3xl",
  xl: "size-28 text-4xl sm:size-36 sm:text-5xl",
} as const;

/** Avatar redondo com anel prateado; sem imagem, a inicial na fonte de display. */
export function DarkgramAvatar({
  profile,
  size = "sm",
  className,
}: {
  profile: Pick<DarkgramProfile, "displayName" | "avatarUrl" | "memorial">;
  size?: keyof typeof SIZES;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full border border-ornament-gold/40 bg-surface-wine font-display text-ornament-gold/80",
        profile.memorial && "grayscale",
        SIZES[size],
        className,
      )}
    >
      {profile.avatarUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={profile.avatarUrl} alt="" className="size-full object-cover object-[center_20%]" />
      ) : (
        <span aria-hidden="true">{profile.displayName.match(/[\p{L}\p{N}]/u)?.[0]?.toUpperCase() ?? "?"}</span>
      )}
    </span>
  );
}
