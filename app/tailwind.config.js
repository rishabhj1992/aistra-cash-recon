/* Aistra Tailwind config (Vite).
   Maps Aistra tokens onto Tailwind utilities so bg-surface, text-muted,
   rounded-md, font-num resolve to the design system values. Points at the CSS
   variables in aistra-theme.css, so light/dark and brand swaps keep working.
   One element uses either a component class (card, btn) OR these utilities. */

export default {
  darkMode: ["selector", '[data-theme="dark"]'],
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    screens: { sm: "640px", md: "768px", lg: "1024px", xl: "1280px" },
    colors: {
      transparent: "transparent",
      current: "currentColor",
      white: "#ffffff",
      black: "#000000",

      bg: "var(--bg)",
      surface: "var(--surface)",
      "surface-2": "var(--surface-2)",
      "surface-3": "var(--surface-3)",

      text: "var(--text)",
      "text-secondary": "var(--text-secondary)",
      muted: "var(--text-muted)",

      border: "var(--border-color)",
      "border-strong": "var(--border-strong-color)",

      brand: "var(--brand)",
      "brand-strong": "var(--brand-strong)",
      "brand-fg": "var(--brand-fg)",
      "brand-tint": "var(--brand-tint)",

      success: "var(--success)",
      "success-tint": "var(--success-tint)",
      warning: "var(--warning)",
      "warning-tint": "var(--warning-tint)",
      danger: "var(--danger)",
      "danger-tint": "var(--danger-tint)",
      info: "var(--info)",
      "info-tint": "var(--info-tint)",

      "num-pos": "var(--num-pos)",
      "num-neg": "var(--num-neg)",

      c1: "var(--c1)", c2: "var(--c2)", c3: "var(--c3)",
      c4: "var(--c4)", c5: "var(--c5)", c6: "var(--c6)",

      n: {
        25: "var(--n-25)", 50: "var(--n-50)", 100: "var(--n-100)",
        200: "var(--n-200)", 300: "var(--n-300)", 400: "var(--n-400)",
        500: "var(--n-500)", 600: "var(--n-600)", 700: "var(--n-700)",
        800: "var(--n-800)", 900: "var(--n-900)",
      },
    },
    fontFamily: {
      sans: "var(--font-body)",
      display: "var(--font-display)",
      num: "var(--font-num)",
      mono: "var(--font-mono)",
    },
    borderRadius: {
      none: "0",
      xs: "var(--r-xs)",
      sm: "var(--r-sm)",
      DEFAULT: "var(--r-sm)",
      md: "var(--r-md)",
      lg: "var(--r-lg)",
      pill: "var(--r-pill)",
      full: "9999px",
    },
    boxShadow: {
      none: "none",
      sm: "var(--shadow-sm)",
      md: "var(--shadow-md)",
      lg: "var(--shadow-lg)",
      ring: "var(--ring)",
    },
    zIndex: {
      0: "0", sticky: "var(--z-sticky)", dropdown: "var(--z-dropdown)",
      scrim: "var(--z-scrim)", sidebar: "var(--z-sidebar)", popover: "var(--z-popover)",
      overlay: "var(--z-overlay)", ctx: "var(--z-ctx)", toast: "var(--z-toast)",
      tooltip: "var(--z-tooltip)",
    },
    transitionDuration: { fast: "120ms", DEFAULT: "180ms", slow: "240ms" },
    transitionTimingFunction: { DEFAULT: "cubic-bezier(.2,0,0,1)" },
    extend: {
      borderColor: { DEFAULT: "var(--border-color)" },
      ringColor: { DEFAULT: "var(--brand)" },
      maxWidth: { page: "var(--page-max)" },
      spacing: {
        1: "var(--s-1)", 2: "var(--s-2)", 3: "var(--s-3)", 4: "var(--s-4)",
        5: "var(--s-5)", 6: "var(--s-6)", 8: "var(--s-8)", 10: "var(--s-10)",
        12: "var(--s-12)", 16: "var(--s-16)",
      },
      fontSize: {
        xs: ["12px", "16px"],
        sm: ["13px", "18px"],
        base: ["14px", "20px"],
        lg: ["18px", "24px"],
        xl: ["22px", "28px"],
        "2xl": ["28px", "32px"],
        "4xl": ["46px", "52px"],
      },
    },
  },
  plugins: [],
};
