import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Zicode Flow",
  description: "Proposals, invoices and payments for web designers.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="antialiased">{children}</body>
    </html>
  );
}