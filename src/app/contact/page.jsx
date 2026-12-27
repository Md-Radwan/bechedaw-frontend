"use client";

import { useState } from "react";
import Link from "next/link";
import toast from "react-hot-toast";
import { CheckCircle2, Clock, Mail, MapPin, MessageSquareText, Phone, Send } from "lucide-react";
import { Spinner } from "@/components/ui";
import { api } from "@/lib/api";

const CONTACT_INFO = [
  { icon: Mail, label: "Email support", value: "support@bechedaw.com", hint: "We reply within 1–2 business days" },
  { icon: Phone, label: "Call us", value: "+880 1700-000000", hint: "Sat–Thu, 10am–6pm (BST)" },
  { icon: MapPin, label: "Head office", value: "Dhaka, Bangladesh", hint: "Community marketplace, online-first" },
];

export default function ContactPage() {
  const [form, setForm] = useState({ name: "", email: "", subject: "", message: "" });
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState(null);

  const update = (key) => (event) => setForm((prev) => ({ ...prev, [key]: event.target.value }));

  const onSubmit = async (event) => {
    event.preventDefault();
    setError(null);
    setSending(true);
    try {
      const res = await api.post("/api/contact", form, { auth: false });
      setSent(true);
      toast.success(res.data?.message || "Message sent! We'll get back to you soon.");
    } catch (err) {
      setError(err?.message || "Could not send your message. Please try again.");
    } finally {
      setSending(false);
    }
  };

  return (
    <div>
      <section className="border-b border-slate-200 bg-white">
        <div className="container-page py-12 sm:py-16">
          <nav className="text-xs font-medium text-slate-500" aria-label="Breadcrumb">
            <Link href="/" className="hover:text-brand-700">Home</Link> <span className="mx-1.5">/</span> Contact
          </nav>
          <span className="section-eyebrow mt-4"><MessageSquareText className="h-3.5 w-3.5" /> We&apos;re here to help</span>
          <h1 className="section-title mt-3">Contact Bechedaw</h1>
          <p className="mt-3 max-w-2xl text-slate-600">
            Questions about an order, a payment, or selling on Bechedaw? Send us a message and our community support
            team will get back to you.
          </p>
        </div>
      </section>

      <section className="container-page grid gap-8 py-12 lg:grid-cols-12">
        <div className="lg:col-span-4">
          <div className="space-y-4">
            {CONTACT_INFO.map((item) => (
              <div key={item.label} className="card flex items-start gap-4 p-5">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-700 ring-1 ring-brand-100">
                  <item.icon className="h-5 w-5" />
                </span>
                <div>
                  <p className="text-xs font-semibold tracking-wide text-slate-500 uppercase">{item.label}</p>
                  <p className="mt-0.5 font-semibold text-slate-900">{item.value}</p>
                  <p className="mt-0.5 text-xs text-slate-500">{item.hint}</p>
                </div>
              </div>
            ))}
            <div className="rounded-2xl border border-amber-200 bg-amber-50 p-5">
              <p className="flex items-center gap-2 text-sm font-bold text-amber-900">
                <Clock className="h-4 w-4" /> Order or payment issue?
              </p>
              <p className="mt-1.5 text-sm leading-relaxed text-amber-800">
                Include your order number (the last 6 characters shown in your dashboard) and the email on your
                account so we can help faster. Never share your card number or password with anyone.
              </p>
            </div>
          </div>
        </div>

        <div className="lg:col-span-8">
          <div className="card p-6 sm:p-8">
            {sent ? (
              <div className="flex flex-col items-center py-10 text-center">
                <span className="flex h-16 w-16 items-center justify-center rounded-full bg-brand-50 text-brand-600 ring-1 ring-brand-100">
                  <CheckCircle2 className="h-8 w-8" />
                </span>
                <h2 className="mt-5 text-2xl font-bold text-slate-900">Message sent — thank you!</h2>
                <p className="mt-2 max-w-md text-slate-600">
                  Our support team has received your message and will reply to the email address you provided within
                  1–2 business days.
                </p>
                <div className="mt-6 flex flex-wrap justify-center gap-2">
                  <Link href="/listings" className="btn-primary">Browse listings</Link>
                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={() => {
                      setSent(false);
                      setForm({ name: "", email: "", subject: "", message: "" });
                    }}
                  >
                    Send another message
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={onSubmit} className="space-y-5">
                <h2 className="text-xl font-bold text-slate-900">Send us a message</h2>
                <div className="grid gap-5 sm:grid-cols-2">
                  <div>
                    <label className="label" htmlFor="contact-name">Full name</label>
                    <input
                      id="contact-name"
                      className="input"
                      required
                      minLength={2}
                      maxLength={80}
                      value={form.name}
                      onChange={update("name")}
                      placeholder="Your name"
                      autoComplete="name"
                    />
                  </div>
                  <div>
                    <label className="label" htmlFor="contact-email">Email address</label>
                    <input
                      id="contact-email"
                      type="email"
                      className="input"
                      required
                      value={form.email}
                      onChange={update("email")}
                      placeholder="you@example.com"
                      autoComplete="email"
                    />
                  </div>
                </div>
                <div>
                  <label className="label" htmlFor="contact-subject">Subject</label>
                  <input
                    id="contact-subject"
                    className="input"
                    required
                    minLength={3}
                    maxLength={120}
                    value={form.subject}
                    onChange={update("subject")}
                    placeholder="e.g. Question about order #ABC123"
                  />
                </div>
                <div>
                  <label className="label" htmlFor="contact-message">Message</label>
                  <textarea
                    id="contact-message"
                    className="textarea"
                    rows={6}
                    required
                    minLength={10}
                    maxLength={2000}
                    value={form.message}
                    onChange={update("message")}
                    placeholder="Tell us how we can help…"
                  />
                  <p className="mt-1 text-xs text-slate-500">{form.message.length}/2000 characters</p>
                </div>
                {error ? (
                  <p className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700" role="alert">
                    {error}
                  </p>
                ) : null}
                <button type="submit" className="btn-primary btn-lg w-full sm:w-auto" disabled={sending}>
                  {sending ? <Spinner className="h-4 w-4" /> : <Send className="h-4 w-4" />}
                  {sending ? "Sending…" : "Send message"}
                </button>
              </form>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
