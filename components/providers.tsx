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
            borderColor: "#e2e7f0",
            color: "#101828",
          },
        }}
      />
    </>
  );
}
