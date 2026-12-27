"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { PageLoader } from "@/components/ui";
import { useAuth } from "@/context/AuthContext";

export default function DashboardIndexPage() {
  const router = useRouter();
  const { loading, isAuthenticated, role } = useAuth();

  useEffect(() => {
    if (loading) return;
    if (!isAuthenticated) {
      router.replace("/login?next=%2Fdashboard");
      return;
    }
    if (role === "admin") router.replace("/dashboard/admin");
    else if (role === "seller") router.replace("/dashboard/seller");
    else router.replace("/dashboard/user");
  }, [loading, isAuthenticated, role, router]);

  return <PageLoader label="Opening your dashboard…" />;
}
