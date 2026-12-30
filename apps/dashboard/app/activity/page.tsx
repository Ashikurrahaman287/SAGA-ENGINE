import type { Metadata } from "next";
import { History } from "lucide-react";
import { ModulePlaceholder } from "@/components/ui/module-placeholder";

export const metadata: Metadata = { title: "Activity Logs" };

export default function ActivityPage() {
  return <ModulePlaceholder title="Activity Logs" description="Review administrator and system audit activity after backend integration." icon={History} />;
}
