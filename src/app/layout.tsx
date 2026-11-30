import type { Metadata } from "next";
import "./globals.css";
import { AppHeader } from "@/components/AppHeader";

export const metadata: Metadata = {
  title: "VoiceFirst — Don't Fill. Just Speak.",
  description:
    "Conversational voice feedback platform. Speak naturally in Hindi, English, or Hinglish instead of filling out forms.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen flex flex-col bg-zinc-50 text-zinc-950">
        <AppHeader />
        <main className="flex-1">{children}</main>
        <footer className="border-t border-zinc-200 bg-white py-4 text-xs text-zinc-500">
          <div className="mx-auto max-w-5xl px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-2 text-center sm:text-left">
            <span className="text-zinc-600">
              VoiceFirst · Conversational Feedback Platform
            </span>
            <span>
              Anonymous service feedback only. Do not enter personal identifiers or medical records.
            </span>
          </div>
        </footer>
      </body>
    </html>
  );
}
