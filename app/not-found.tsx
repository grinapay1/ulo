import Link from "next/link";
import { Logo } from "@/components/brand/logo";

export default function NotFound() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-ulo-mist px-4 text-center">
      <Logo variant="stacked" height={88} />
      <h1 className="mt-6 font-heading text-3xl font-semibold">This room is empty</h1>
      <p className="mt-2 text-sm text-ulo-ink/65">The page you asked for is not in the house.</p>
      <Link href="/dashboard" className="mt-6 cursor-pointer rounded-lg bg-ulo-green px-4 py-2 text-sm font-medium text-white">
        Go home
      </Link>
    </main>
  );
}
