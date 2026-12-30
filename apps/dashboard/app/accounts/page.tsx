import type { Metadata } from "next";
import { Users } from "lucide-react";
import { ModulePlaceholder } from "@/components/ui/module-placeholder";

export const metadata: Metadata = { title: "Accounts" };

export default function AccountsPage() {
  return <ModulePlaceholder title="Accounts" description="Manage authorized Telegram accounts and connection status." icon={Users} />;
}
