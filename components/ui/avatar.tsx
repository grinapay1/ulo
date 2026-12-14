import { cn, initials } from "@/lib/utils";

const tones = [
  "bg-ulo-green text-white",
  "bg-ulo-deep text-white",
  "bg-ulo-light text-ulo-deep",
  "bg-emerald-700 text-white",
  "bg-lime-700 text-white",
];

export function Avatar({ name, size = "md" }: { name: string; size?: "sm" | "md" | "lg" }) {
  const tone = tones[name.length % tones.length];
  return (
    <span
      className={cn(
        "inline-flex items-center justify-center rounded-full font-heading font-semibold",
        tone,
        size === "sm" && "h-7 w-7 text-[10px]",
        size === "md" && "h-9 w-9 text-xs",
        size === "lg" && "h-12 w-12 text-sm",
      )}
      aria-hidden
    >
      {initials(name)}
    </span>
  );
}
