import type { Config } from "tailwindcss";
import animate from "tailwindcss-animate";

/**
 * Designsystem: nuechternes Labor-/Analyse-Werkzeug.
 * Farben kommen ausschliesslich aus CSS-Variablen (siehe src/styles/index.css),
 * damit Hell-/Dunkelmodus ueber eine Klasse `.dark` umschalten kann.
 * Bewusst kein Marketing-Look: gedeckte Slate-/Blautoene, klare Severity-Farben.
 */
const config: Config = {
  darkMode: ["class"],
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    container: {
      center: true,
      padding: "1rem",
    },
    extend: {
      colors: {
        border: "hsl(var(--border))",
        "border-subtle": "hsl(var(--border-subtle))",
        "border-strong": "hsl(var(--border-strong))",
        "card-border": "hsl(var(--card-border))",
        input: "hsl(var(--input))",
        ring: "hsl(var(--ring))",
        background: "hsl(var(--background))",
        foreground: "hsl(var(--foreground))",
        primary: {
          DEFAULT: "hsl(var(--primary))",
          foreground: "hsl(var(--primary-foreground))",
        },
        secondary: {
          DEFAULT: "hsl(var(--secondary))",
          foreground: "hsl(var(--secondary-foreground))",
        },
        muted: {
          DEFAULT: "hsl(var(--muted))",
          foreground: "hsl(var(--muted-foreground))",
        },
        accent: {
          DEFAULT: "hsl(var(--accent))",
          foreground: "hsl(var(--accent-foreground))",
        },
        card: {
          DEFAULT: "hsl(var(--card))",
          foreground: "hsl(var(--card-foreground))",
        },
        popover: {
          DEFAULT: "hsl(var(--popover))",
          foreground: "hsl(var(--popover-foreground))",
        },
        // Fachliche Severity-Farben (Domain-Warnungen, Validierungsstatus).
        info: {
          DEFAULT: "hsl(var(--info))",
          foreground: "hsl(var(--info-foreground))",
        },
        warning: {
          DEFAULT: "hsl(var(--warning))",
          foreground: "hsl(var(--warning-foreground))",
        },
        danger: {
          DEFAULT: "hsl(var(--danger))",
          foreground: "hsl(var(--danger-foreground))",
        },
        success: {
          DEFAULT: "hsl(var(--success))",
          foreground: "hsl(var(--success-foreground))",
        },
        neutral: {
          DEFAULT: "hsl(var(--neutral))",
          foreground: "hsl(var(--neutral-foreground))",
        },
        stale: {
          DEFAULT: "hsl(var(--stale))",
          foreground: "hsl(var(--stale-foreground))",
        },
        disconnected: {
          DEFAULT: "hsl(var(--disconnected))",
          foreground: "hsl(var(--disconnected-foreground))",
        },
        pending: {
          DEFAULT: "hsl(var(--pending))",
          foreground: "hsl(var(--pending-foreground))",
        },
        chart: {
          primary: "hsl(var(--chart-primary))",
          secondary: "hsl(var(--chart-secondary))",
          tertiary: "hsl(var(--chart-tertiary))",
          muted: "hsl(var(--chart-muted))",
          precision: "hsl(var(--chart-precision))",
          bias: "hsl(var(--chart-bias))",
          additional: "hsl(var(--chart-additional))",
          validation: "hsl(var(--chart-validation))",
        },
      },
      spacing: {
        ds0: "var(--space-0)",
        ds1: "var(--space-1)",
        ds2: "var(--space-2)",
        ds3: "var(--space-3)",
        ds4: "var(--space-4)",
        ds5: "var(--space-5)",
        ds6: "var(--space-6)",
        ds8: "var(--space-8)",
      },
      borderRadius: {
        xs: "var(--radius-xs)",
        lg: "var(--radius)",
        md: "calc(var(--radius) - 2px)",
        sm: "calc(var(--radius) - 4px)",
        card: "var(--radius-card)",
        control: "var(--radius-control)",
      },
      boxShadow: {
        card: "var(--shadow-card)",
        overlay: "var(--shadow-overlay)",
      },
      fontSize: {
        caption: "var(--font-size-caption)",
        body: "var(--font-size-body)",
        title: "var(--font-size-title)",
      },
      fontFamily: {
        sans: ["Inter", "ui-sans-serif", "system-ui", "sans-serif"],
        // Audit-Werte/Trace werden monospaced gerendert (verbatim, gut ablesbar).
        mono: ["ui-monospace", "SFMono-Regular", "Menlo", "Consolas", "monospace"],
      },
    },
  },
  plugins: [animate],
};

export default config;
