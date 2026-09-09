import React from "react";
import Link from "next/link";
import { AlertTriangle, ArrowLeft } from "lucide-react";

export default function NotFound() {
  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center p-4">
      {/* Background glow effects */}
      <div className="absolute top-1/3 left-1/3 w-80 h-80 bg-primary/10 rounded-full filter blur-[100px] pointer-events-none"></div>

      <div className="text-center space-y-8 max-w-md p-8 glass-card rounded-lg z-10">
        <div className="flex justify-center">
          <div className="p-4 bg-error/10 border border-error/20 rounded-full">
            <AlertTriangle className="w-10 h-10 text-error glow-text" />
          </div>
        </div>

        <div className="space-y-3">
          <h2 className="text-3xl font-extrabold text-text-primary tracking-tight font-sans">
            Page Not Found
          </h2>
          <p className="text-text-secondary text-sm leading-relaxed">
            The clinical module or dashboard panel you are trying to access does
            not exist or has not been provisioned in Phase 1.
          </p>
        </div>

        <div className="pt-2">
          <Link
            href="/dashboard"
            className="inline-flex items-center space-x-2 px-5 py-2.5 bg-primary hover:bg-primary-hover text-background rounded-lg font-semibold text-sm transition-all duration-200"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Dashboard</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
