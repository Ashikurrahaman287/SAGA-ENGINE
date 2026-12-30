import type { Metadata } from "next";
import { Boxes } from "lucide-react";
import { ModulePlaceholder } from "@/components/ui/module-placeholder";

export const metadata: Metadata = { title: "Groups" };

export default function GroupsPage() {
  return <ModulePlaceholder title="Groups" description="Review synchronized Telegram groups and destination access." icon={Boxes} />;
}
