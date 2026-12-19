/**
 * File: layout.tsx
 *
 * Purpose:
 * Root layout component for the Next.js frontend application.
 * Wraps the entire component tree with global context providers (Theme, Auth, Toast)
 * and mounts global overlays like the CommandPalette (Cmd+K).
 *
 * Why this file exists:
 * Serves as the top-level shell configuring global typography (Outfit font),
 * theme attributes (`data-theme`, `data-mode`), and application-wide providers.
 *
 * Important:
 * - Providers are ordered: ThemeProvider -> AuthProvider -> ToastProvider -> children.
 * - Global CommandPalette is mounted here so it responds to Cmd+K across all routes.
 *
 * Related features:
 * All pages and views in the application.
 */
import type { Metadata, Viewport } from "next";
import { Outfit } from "next/font/google";
import "./globals.css";
import { AuthProvider } from "@/context/AuthContext";
import { ThemeProvider } from "@/context/ThemeContext";
import { ToastProvider } from "@/context/ToastContext";
import { SidebarProvider } from "@/context/SidebarContext";
import { CommandPalette } from "@/components/common/CommandPalette";

const outfit = Outfit({
  subsets: ["latin"],
  variable: "--font-sans",
  display: "swap",
});

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
};

export const metadata: Metadata = {
  title: "Anan HMS - Clinic & Hospital Portal",
  description:
    "A modern, modular monolith SaaS for medical clinics, schedules, patients, and billing.",
  icons: {
    icon: "/favicon.ico",
    shortcut: "/icon.png",
    apple: "/apple-icon.png",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={outfit.variable} data-mode="light" data-theme="cyan">
      <body className={outfit.className}>
        <ThemeProvider>
          <AuthProvider>
            <SidebarProvider>
              <ToastProvider>
                {children}
                <CommandPalette />
              </ToastProvider>
            </SidebarProvider>
          </AuthProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
