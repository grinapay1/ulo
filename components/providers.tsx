"use client";

import { Toaster } from "sonner";

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <>
      {children}
      <Toaster
        position="top-right"
        toastOptions={{
          className: "font-sans",
          style: {
            borderColor: "#d5e7db",
            color: "#0a3d20",
          },
        }}
      />
    </>
  );
}
