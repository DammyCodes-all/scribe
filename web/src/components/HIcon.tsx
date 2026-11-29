import { HugeiconsIcon } from '@hugeicons/react';

type HIconData = Parameters<typeof HugeiconsIcon>[0]['icon'];

// Single icon primitive for the whole app — Hugeicons stroke icons only.
// No emojis, no lucide, no text glyphs standing in for icons.
export default function HIcon({
  icon,
  size = 16,
  strokeWidth = 2,
  className,
}: {
  icon: HIconData;
  size?: number | string;
  strokeWidth?: number | string;
  className?: string;
}) {
  return (
    <HugeiconsIcon
      icon={icon}
      size={size}
      strokeWidth={strokeWidth as number}
      className={className}
    />
  );
}
