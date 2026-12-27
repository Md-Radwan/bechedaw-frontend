"use client";

import { usePathname } from "next/navigation";
import Footer from "./Footer";

/** Footers are hidden inside the app-style dashboard for a focused workspace. */
export default function FooterGate() {
  const pathname = usePathname();
  if (pathname?.startsWith("/dashboard")) return null;
  return <Footer />;
}
