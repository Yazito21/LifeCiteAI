import type { Metadata } from "next";
import { GuideView } from "@/components/user-guide/guide-view";

export const metadata: Metadata = { title: "User Guide | LifeCiteAI", robots: { index: false, follow: false } };

export default function UserGuideOverview() {
  return <GuideView slug="" />;
}
