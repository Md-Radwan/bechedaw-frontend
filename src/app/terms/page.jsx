import Link from "next/link";
import { FileText } from "lucide-react";

export const metadata = {
  title: "Terms & Conditions",
  description: "The terms and conditions for buying and selling on Bechedaw.com.",
};

const SECTIONS = [
  {
    title: "1. Acceptance of these terms",
    body: [
      "By creating an account, browsing listings, or buying or selling on Bechedaw.com (the \"Platform\"), you agree to these Terms & Conditions. If you do not agree, please do not use the Platform.",
      "You must be at least 18 years old, or have permission from a parent or guardian, to create an account or complete a transaction.",
    ],
  },
  {
    title: "2. Accounts and roles",
    body: [
      "Buyers can create a free account with a name, email address and password. Passwords must be at least 6 characters and include uppercase and lowercase letters.",
      "Any member can apply to become a seller by submitting a business name, business description and a valid NID or supporting document. Seller accounts stay pending until an admin approves them. Pending, rejected or suspended accounts cannot list items or access seller tools.",
      "You are responsible for keeping your login details secure and for all activity under your account. Provide accurate information and keep your profile up to date.",
    ],
  },
  {
    title: "3. Listings and moderation",
    body: [
      "Sellers may list items with accurate titles, descriptions, photos, categories, conditions and prices. New and edited listings are reviewed by our moderation team before they appear publicly. Editing an approved listing returns it to pending review.",
      "We may approve, reject, feature, remove or restrict any listing that breaks these terms or appears misleading, unsafe, counterfeit or prohibited. Sold listings remain in order history and cannot be deleted.",
      "Prohibited items include illegal goods, weapons, drugs, stolen items, counterfeit products, adult content, live animals, and anything that infringes another person's rights.",
    ],
  },
  {
    title: "4. Buying and payments",
    body: [
      "Prices shown on listings are set by sellers in Bangladeshi Taka (BDT). When you click Buy Now, the price, seller, currency and total are read from our database — never from your browser.",
      "Card payments are processed by Stripe on their secure checkout page. An order is only marked as paid after our server retrieves the payment session directly from Stripe and verifies its ownership, paid status, amount and currency. If verification fails or is interrupted, no order is confirmed and you can retry from your orders dashboard.",
      "If an item becomes unavailable after a successful payment, we will arrange a refund to your original payment method. Only buyers with a delivered, paid order may leave a review, and each order can be reviewed once (1–5 stars).",
    ],
  },
  {
    title: "5. Shipping, delivery and refunds",
    body: [
      "Sellers are responsible for packing and shipping sold items promptly after payment is confirmed, and for marking orders as shipped. Buyers should mark an order as delivered once they receive it.",
      "If there is a problem with an order, contact support. Administrators may issue refunds to the original payment method for eligible paid orders. Refunded orders are marked accordingly in your dashboard.",
    ],
  },
  {
    title: "6. Reviews and community conduct",
    body: [
      "Reviews must reflect genuine experiences with a delivered order. Fake, abusive, defamatory or promotional reviews are not allowed and may be removed by administrators.",
      "Be respectful in messages and interactions. Harassment, spam, fraud or attempts to bypass our security or payment systems will result in suspension.",
    ],
  },
  {
    title: "7. Privacy and data",
    body: [
      "We store the information needed to run the marketplace: account details, listings, orders, payment records and notifications. We never expose credentials or full payment card details — card data is handled by Stripe.",
      "Your session is managed with secure cookies, and API requests require a signed token issued by our authentication service. We use your data only to operate, secure and improve the Platform.",
    ],
  },
  {
    title: "8. Suspension and termination",
    body: [
      "We may suspend or ban accounts that violate these terms or put the community at risk. Suspended accounts cannot sign in, create listings or place orders. If you believe a decision was made in error, contact support.",
    ],
  },
  {
    title: "9. Changes and contact",
    body: [
      "We may update these terms as the Platform evolves. Significant changes will be reflected on this page. Questions? Reach us through the contact page or at support@bechedaw.com.",
    ],
  },
];

export default function TermsPage() {
  return (
    <div>
      <section className="border-b border-slate-200 bg-white">
        <div className="container-page py-12 sm:py-16">
          <nav className="text-xs font-medium text-slate-500" aria-label="Breadcrumb">
            <Link href="/" className="hover:text-brand-700">Home</Link> <span className="mx-1.5">/</span> Terms &amp; Conditions
          </nav>
          <span className="section-eyebrow mt-4"><FileText className="h-3.5 w-3.5" /> Legal</span>
          <h1 className="section-title mt-3">Terms &amp; Conditions</h1>
          <p className="mt-3 max-w-2xl text-slate-600">
            The rules for using Bechedaw.com. Written to be clear — the short version is: be honest, be kind, and trade
            safely.
          </p>
          <p className="mt-2 text-xs text-slate-500">Last updated: {new Date().toLocaleDateString("en-US", { month: "long", year: "numeric" })}</p>
        </div>
      </section>

      <section className="container-page py-12">
        <div className="grid gap-10 lg:grid-cols-12">
          <aside className="lg:col-span-4">
            <div className="card sticky top-24 p-5">
              <p className="text-xs font-semibold tracking-wide text-slate-500 uppercase">On this page</p>
              <nav className="mt-3 space-y-2 text-sm">
                {SECTIONS.map((section, index) => (
                  <a
                    key={section.title}
                    href={`#section-${index}`}
                    className="block rounded-lg px-2.5 py-1.5 text-slate-600 transition hover:bg-brand-50 hover:text-brand-800"
                  >
                    {section.title}
                  </a>
                ))}
              </nav>
            </div>
          </aside>
          <article className="space-y-8 lg:col-span-8">
            {SECTIONS.map((section, index) => (
              <section key={section.title} id={`section-${index}`} className="card scroll-mt-28 p-6 sm:p-8">
                <h2 className="text-xl font-bold text-slate-900">{section.title}</h2>
                <div className="mt-3 space-y-3">
                  {section.body.map((paragraph) => (
                    <p key={paragraph.slice(0, 40)} className="text-sm leading-relaxed text-slate-600 sm:text-[0.95rem]">
                      {paragraph}
                    </p>
                  ))}
                </div>
              </section>
            ))}
            <div className="rounded-2xl border border-brand-200 bg-brand-50 p-6 text-sm text-brand-900">
              Still have questions? Visit our{" "}
              <Link href="/contact" className="font-semibold underline underline-offset-2">Contact page</Link> or read{" "}
              <Link href="/about" className="font-semibold underline underline-offset-2">About Bechedaw</Link>.
            </div>
          </article>
        </div>
      </section>
    </div>
  );
}
