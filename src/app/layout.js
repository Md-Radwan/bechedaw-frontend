import { Geist, Geist_Mono } from "next/font/google";
import { Toaster } from "react-hot-toast";
import "./globals.css";
import { AuthProvider } from "@/context/AuthContext";
import Navbar from "@/components/layout/Navbar";
import FooterGate from "@/components/layout/FooterGate";
import AssistantWidget from "@/components/assistant/AssistantWidget";
import Chatbot from "@/components/chatbot";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata = {
  title: {
    default: "Bechedaw.com — Community Buy & Sell Marketplace",
    template: "%s · Bechedaw.com",
  },
  description:
    "Bechedaw.com is Bangladesh's trusted community marketplace to buy and sell new and pre-loved items with verified sellers and secure card payments.",
  keywords: ["Bechedaw", "marketplace", "buy and sell", "Bangladesh", "community marketplace"],
  openGraph: {
    title: "Bechedaw.com — Community Buy & Sell Marketplace",
    description: "Buy and sell with real people in your community. Verified sellers, secure card payments.",
    type: "website",
  },
};

export default function RootLayout({ children }) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col" suppressHydrationWarning>
        <AuthProvider>
          <Navbar />
          <main className="flex-1">{children}</main>
          <FooterGate />
          {/* <AssistantWidget /> */}
          <Chatbot />
          <Toaster
            position="top-center"
            toastOptions={{
              duration: 3500,
              style: {
                borderRadius: "14px",
                background: "#0f172a",
                color: "#fff",
                fontSize: "14px",
                padding: "10px 16px",
              },
              success: { iconTheme: { primary: "#27a271", secondary: "#fff" } },
              error: { iconTheme: { primary: "#e11d48", secondary: "#fff" } },
            }}
          />
        </AuthProvider>
      </body>
    </html>
  );
}
