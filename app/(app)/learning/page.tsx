import { redirect } from "next/navigation";

/**
 * Learning now lives inside HR, side by side with Leave — keep old links
 * and bookmarks working. Course and lesson pages keep their own URLs
 * under /learning/... and are reached from the HR Learning section.
 */
export default function LearningPage() {
  redirect("/hr#learning");
}
