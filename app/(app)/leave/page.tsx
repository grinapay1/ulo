import { redirect } from "next/navigation";

/** Leave now lives inside HR — keep old links and bookmarks working. */
export default function LeavePage() {
  redirect("/hr#leave");
}
