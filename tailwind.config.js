/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./src/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        background: "#0b0d10",
        surface: {
          DEFAULT: "#12161b",
          hover: "#191f27",
        },
        border: {
          DEFAULT: "#202730",
          focus: "#0ea5e9",
        },
        primary: {
          DEFAULT: "#0ea5e9",
          hover: "#38bdf8",
        },
        accent: {
          DEFAULT: "#8b5cf6",
          hover: "#a78bfa",
        },
        success: {
          DEFAULT: "#10b981",
        },
        warning: {
          DEFAULT: "#f59e0b",
        },
        info: {
          DEFAULT: "#38bdf8",
        },
        error: {
          DEFAULT: "#f43f5e",
        },
        text: {
          primary: "#f8fafc",
          secondary: "#94a3b8",
          muted: "#64748b",
        },
        "text-primary": "#f8fafc",
        "text-secondary": "#94a3b8",
        "text-muted": "#64748b",
      },
      fontFamily: {
        sans: ["var(--font-sans)", "Outfit", "-apple-system", "sans-serif"],
      },
      fontSize: {
        xxs: ["0.65rem", { lineHeight: "0.85rem" }],
      },
      borderRadius: {
        lg: "16px",
        md: "12px",
        sm: "8px",
      },
    },
  },
  plugins: [],
};
