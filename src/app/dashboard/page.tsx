import type { Metadata } from "next"
import { Dashboard } from "@/components/dashboard/dashboard"

export const metadata: Metadata = {
  title: "Dashboard",
  description: "Every call the receptionist took, the outcomes, the knowledge base and the escalation rules.",
  alternates: { canonical: "/dashboard" },
}

export default function DashboardPage() {
  return <Dashboard />
}
