import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "TaskMesh",
  description: "Web-first personal AI agent platform"
};

export default function RootLayout({
  children
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}

