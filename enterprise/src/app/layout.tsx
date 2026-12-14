import type { Metadata } from "next";
import type { ReactNode } from "react";
import { FeedbackProvider } from "@/components/feedback";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "RicozEdu — Enterprise Education Management", template: "%s · RicozEdu" },
  description: "Multi-institution education management platform for students, teachers, courses, attendance and assessment.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body className="antialiased">
        <FeedbackProvider>{children}</FeedbackProvider>
      </body>
    </html>
  );
}
