import { cn } from "@/lib/utils";

export function Label({ className, ...props }: React.LabelHTMLAttributes<HTMLLabelElement>) {
  return <label className={cn("mb-1.5 block text-sm font-medium text-ulo-ink", className)} {...props} />;
}

export function Input({ className, ...props }: React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className={cn(
        "w-full cursor-text rounded-lg border border-ulo-line bg-ulo-field px-3 py-2.5 text-sm text-ulo-ink outline-none transition placeholder:text-ulo-ink/40 focus:border-ulo-gold",
        className,
      )}
      {...props}
    />
  );
}

export function Textarea({ className, ...props }: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      className={cn(
        "w-full cursor-text rounded-lg border border-ulo-line bg-ulo-field px-3 py-2.5 text-sm text-ulo-ink outline-none transition placeholder:text-ulo-ink/40 focus:border-ulo-gold",
        className,
      )}
      {...props}
    />
  );
}

export function Select({ className, ...props }: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select
      className={cn(
        "w-full cursor-pointer rounded-lg border border-ulo-line bg-ulo-field px-3 py-2.5 text-sm text-ulo-ink outline-none transition focus:border-ulo-gold",
        className,
      )}
      {...props}
    />
  );
}
