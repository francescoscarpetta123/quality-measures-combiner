import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Quality Measures Combiner",
  description: "Combine quality measure Excel files into one unified table",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="antialiased min-h-screen">
        {children}
      </body>
    </html>
  );
}

