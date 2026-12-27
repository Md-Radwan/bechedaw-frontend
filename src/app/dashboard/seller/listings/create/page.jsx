"use client";

import { useRouter } from "next/navigation";
import Link from "next/link";
import toast from "react-hot-toast";
import { ArrowLeft } from "lucide-react";
import DashboardShell from "@/components/dashboard/DashboardShell";
import ListingForm from "@/components/dashboard/ListingForm";
import { api } from "@/lib/api";

export default function CreateListingPage() {
  const router = useRouter();

  const onSubmit = async (payload) => {
    await api.post("/api/seller/listings", payload);
    toast.success("Listing submitted! It will go live once an admin approves it.");
    router.push("/dashboard/seller/listings?status=pending");
  };

  return (
    <DashboardShell
      title="Create Listing"
      description="Tell buyers what you're selling. Clear photos and honest details get approved faster."
      actions={
        <Link href="/dashboard/seller/listings" className="btn-secondary btn-sm">
          <ArrowLeft className="h-4 w-4" /> Back to listings
        </Link>
      }
    >
      <ListingForm
        submitLabel="Submit for review"
        onSubmit={onSubmit}
        submitHint="Your listing is saved as pending until an admin approves it."
      />
    </DashboardShell>
  );
}
