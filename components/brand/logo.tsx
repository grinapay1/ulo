import Image from "next/image";
import { cn } from "@/lib/utils";

type LogoProps = {
  variant?: "horizontal" | "horizontal-white" | "mark" | "mark-white" | "stacked" | "icon";
  className?: string;
  height?: number;
};

const sources = {
  horizontal: { src: "/brand/ulo-logo-horizontal.svg", width: 148, height: 36, alt: "Ulo" },
  "horizontal-white": {
    src: "/brand/ulo-logo-horizontal-white.svg",
    width: 148,
    height: 36,
    alt: "Ulo",
  },
  mark: { src: "/brand/ulo-mark.svg", width: 40, height: 40, alt: "Ulo" },
  "mark-white": { src: "/brand/ulo-mark-white.svg", width: 40, height: 40, alt: "Ulo" },
  stacked: { src: "/brand/ulo-logo-stacked.svg", width: 88, height: 104, alt: "Ulo" },
  icon: { src: "/brand/ulo-app-icon.svg", width: 40, height: 40, alt: "Ulo" },
} as const;

export function Logo({ variant = "horizontal", className, height }: LogoProps) {
  const asset = sources[variant];
  const renderedHeight = height ?? asset.height;
  const renderedWidth = Math.round((asset.width / asset.height) * renderedHeight);

  return (
    <Image
      src={asset.src}
      alt={asset.alt}
      width={renderedWidth}
      height={renderedHeight}
      className={cn("h-auto w-auto", className)}
      style={{ height: renderedHeight, width: "auto" }}
      priority
      unoptimized
    />
  );
}
