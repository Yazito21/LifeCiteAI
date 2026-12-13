import "./globals.css";
import { Manrope } from "next/font/google";
import { LanguageProvider } from "@/components/language-provider";
import { ChatWidget } from "@/components/chatbot/chat-widget";

const manrope = Manrope({ subsets: ["latin"] });

export const metadata = {
  title: "LifeCiteAI",
  description: "LifeCiteAI: AI search visibility tracking and company performance analytics.",
  icons: { icon: [{ url: "/favicon-32.png", sizes: "32x32", type: "image/png" }, { url: "/favicon-192.png", sizes: "192x192", type: "image/png" }], shortcut: "/favicon.ico", apple: "/apple-touch-icon.png" },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className={manrope.className}><LanguageProvider>{children}<ChatWidget /></LanguageProvider></body>
    </html>
  );
}
