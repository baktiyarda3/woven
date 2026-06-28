import { ReactNode } from "react";
import ClientLayout from "./ClientLayout";
import "./globals.css";

export const metadata = {
  title: "Woven Banaras | Premium Handwoven Banarasi Sarees",
  description: "Explore and purchase high-quality handmade Banarasi Sarees sourced straight from local master weavers.",
};

export default function RootLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <html lang="en">
      <body className="bg-[#FCFAF6] text-stone-900 font-sans antialiased">
        <ClientLayout>{children}</ClientLayout>
      </body>
    </html>
  );
}
