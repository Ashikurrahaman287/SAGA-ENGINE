import type { Metadata } from "next";
import { Send } from "lucide-react";
import { ModulePlaceholder } from "@/components/ui/module-placeholder";

export const metadata: Metadata = { title: "Campaigns" };

export default function CampaignsPage() {
  return <ModulePlaceholder title="Campaigns" description="Create and review controlled communication campaigns." icon={Send} />;
}
