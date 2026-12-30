import type { Metadata } from "next";
import { FileText } from "lucide-react";
import { ModulePlaceholder } from "@/components/ui/module-placeholder";

export const metadata: Metadata = { title: "Message Studio" };

export default function MessagesPage() {
  return <ModulePlaceholder title="Message Studio" description="Prepare, version, and preview approved communication messages." icon={FileText} />;
}
