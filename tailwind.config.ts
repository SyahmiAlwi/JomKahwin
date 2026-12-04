import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        background: "var(--background)",
        foreground: "var(--foreground)",
        primary: {
          DEFAULT: "var(--primary)",
          foreground: "var(--primary-foreground)",
        },
        secondary: {
          DEFAULT: "var(--secondary)",
          foreground: "var(--secondary-foreground)",
        },
        accent: {
          DEFAULT: "var(--accent)",
          foreground: "var(--accent-foreground)",
        },
        muted: {
          DEFAULT: "var(--muted)",
          foreground: "var(--muted-foreground)",
        },
        card: {
          DEFAULT: "var(--card)",
          foreground: "var(--card-foreground)",
        },
        border: "var(--border)",
        input: "var(--input)",
        ring: "var(--ring)",
        // Rose palette
        rose: {
          50: "#FDF5F2",
          100: "#FBEDEF",
          200: "#F3DED8",
          300: "#D4738A",
          400: "#C26F84",
          500: "#B4687D",
          600: "#9C4D63",
          700: "#86405A",
          800: "#6E3349",
          900: "#4A2433",
        },
        // Champagne/gold palette
        champagne: {
          50: "#F2F6F0",
          100: "#E6EEE3",
          200: "#DCE6D8",
          300: "#C3D3BE",
          400: "#9DB59A",
          500: "#88A385",
          600: "#6F8A6C",
          700: "#5F7A5C",
          800: "#4F6A4C",
          900: "#34472F",
        },
        // Ivory palette
        ivory: {
          50: "#FFFCFB",
          100: "#FDF5F2",
          200: "#F8E9E4",
          300: "#F3DED8",
          400: "#EBCFC7",
          500: "#D8C2C7",
        },
        // Keep for backwards compatibility
        cream: "#FDF5F2",
        charcoal: "#2E1F24",
      },
      borderRadius: {
        lg: "var(--radius)",
        md: "calc(var(--radius) - 4px)",
        sm: "calc(var(--radius) - 8px)",
      },
      fontFamily: {
        heading: ["var(--font-heading)", "serif"],
        body: ["var(--font-body)", "sans-serif"],
      },
      backgroundImage: {
        "batik-pattern": "url('/patterns/batik-subtle.png')",
        "rose-gradient": "linear-gradient(180deg, #B4687D 0%, #9C4D63 100%)",
        "gold-gradient": "linear-gradient(180deg, #C3D3BE 0%, #88A385 100%)",
        "dark-gradient": "linear-gradient(165deg, #9C4D63 0%, #86405A 60%, #6E3349 100%)",
        "hero-gradient": "linear-gradient(165deg, #9C4D63 0%, #86405A 60%, #6E3349 100%)",
      },
      boxShadow: {
        "rose-sm": "0 2px 12px rgba(156, 77, 99, 0.15)",
        "rose-md": "0 4px 24px rgba(156, 77, 99, 0.20)",
        "rose-lg": "0 8px 40px rgba(156, 77, 99, 0.25)",
        "gold-sm": "0 2px 12px rgba(111, 138, 108, 0.15)",
        "dark-lg": "0 16px 60px rgba(0, 0, 0, 0.4)",
      },
      animation: {
        float: "float 6s ease-in-out infinite",
        "fade-in": "fadeIn 0.5s ease-out",
        "slide-up": "slideUp 0.5s ease-out",
        shimmer: "shimmer 1.8s infinite",
      },
      keyframes: {
        float: {
          "0%, 100%": { transform: "translateY(0)" },
          "50%": { transform: "translateY(-10px)" },
        },
        fadeIn: {
          "0%": { opacity: "0" },
          "100%": { opacity: "1" },
        },
        slideUp: {
          "0%": { transform: "translateY(20px)", opacity: "0" },
          "100%": { transform: "translateY(0)", opacity: "1" },
        },
        shimmer: {
          "0%": { backgroundPosition: "-200% 0" },
          "100%": { backgroundPosition: "200% 0" },
        },
      },
    },
  },
  plugins: [],
};
export default config;
