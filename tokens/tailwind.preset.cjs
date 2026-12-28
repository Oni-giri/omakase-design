/* Omakase — generated from tokens/tokens.json by scripts/build.mjs. Do not edit by hand. */
// Tailwind v3: presets: [require("omakase-design/tailwind")]. Load css/omakase.css (or tokens/tokens.css) too, so the variables exist.
module.exports = {
  "theme": {
    "extend": {
      "colors": {
        "canvas": "var(--canvas)",
        "surface": "var(--surface)",
        "surface-sunken": "var(--surface-sunken)",
        "glass": "var(--glass)",
        "line": "var(--line)",
        "line-soft": "var(--line-soft)",
        "line-strong": "var(--line-strong)",
        "ink": "var(--ink)",
        "ink-2": "var(--ink-2)",
        "ink-muted": "var(--ink-muted)",
        "ink-subtle": "var(--ink-subtle)",
        "accent": "var(--accent)",
        "accent-strong": "var(--accent-strong)",
        "accent-tint": "var(--accent-tint)",
        "accent-wash": "var(--accent-wash)",
        "on-accent": "var(--on-accent)",
        "bloom-sky": "var(--bloom-sky)",
        "bloom-pink": "var(--bloom-pink)",
        "bloom-sun": "var(--bloom-sun)",
        "bloom-mint": "var(--bloom-mint)",
        "status-spec": "var(--status-spec)",
        "status-open": "var(--status-open)",
        "status-progress": "var(--status-progress)",
        "status-review": "var(--status-review)",
        "status-returned": "var(--status-returned)",
        "status-done": "var(--status-done)",
        "ratio-pass": "var(--ratio-pass)",
        "ratio-fail": "var(--ratio-fail)",
        "ratio-sealed": "var(--ratio-sealed)",
        "ratio-sealed-light": "var(--ratio-sealed-light)",
        "ratio-track": "var(--ratio-track)",
        "mark-neutral": "var(--mark-neutral)",
        "mark-advisory": "var(--mark-advisory)",
        "mark-blocking": "var(--mark-blocking)",
        "label-bug": "var(--label-bug)",
        "label-feature": "var(--label-feature)",
        "label-perf": "var(--label-perf)",
        "label-security": "var(--label-security)",
        "project-sky": "var(--project-sky)",
        "project-pink": "var(--project-pink)",
        "project-amber": "var(--project-amber)",
        "role-author": "var(--role-author)",
        "role-implementer": "var(--role-implementer)",
        "role-reviewer": "var(--role-reviewer)",
        "text-success": "var(--text-success)",
        "text-danger": "var(--text-danger)",
        "text-warning": "var(--text-warning)",
        "success": "var(--success)",
        "danger-tint": "var(--danger-tint)",
        "danger-line": "var(--danger-line)",
        "toast": "var(--toast)",
        "toast-link": "var(--toast-link)",
        "redaction": "var(--redaction)",
        "redaction-light": "var(--redaction-light)",
        "surface-hover": "var(--surface-hover)",
        "surface-inset": "var(--surface-inset)",
        "glass-strong": "var(--glass-strong)",
        "glass-line": "var(--glass-line)",
        "alert": "var(--alert)",
        "scrim": "var(--scrim)"
      },
      "spacing": {
        "om-1": "4px",
        "om-2": "8px",
        "om-3": "12px",
        "om-4": "16px",
        "om-6": "24px",
        "om-8": "32px",
        "om-12": "48px",
        "om-inset": "16px",
        "om-page": "24px",
        "size-control": "36px",
        "size-control-sm": "32px",
        "size-row": "44px",
        "om-1.5": "6px",
        "om-2.5": "10px",
        "om-3.5": "14px",
        "om-4.5": "18px",
        "om-5": "20px",
        "om-7": "28px"
      },
      "borderRadius": {
        "om-bar": "3px",
        "om-xs": "4px",
        "om-sm": "6px",
        "om-md": "8px",
        "om-lg": "8px",
        "om-xl": "12px",
        "om-2xl": "16px",
        "om-phone": "46px",
        "om-full": "999px"
      },
      "boxShadow": {
        "om-card": {
          "light": "0 1px 2px rgba(15,23,42,0.04), 0 10px 28px -14px rgba(15,23,42,0.14)",
          "dark": "0 1px 2px rgba(0,0,0,0.4), 0 12px 30px -14px rgba(0,0,0,0.7)"
        },
        "om-menu": {
          "light": "0 18px 40px -16px rgba(15,23,42,0.35), 0 0 0 1px rgba(15,23,42,0.07)",
          "dark": "0 18px 40px -16px rgba(0,0,0,0.7), 0 0 0 1px rgba(255,255,255,0.06)"
        },
        "om-modal": {
          "light": "0 24px 64px rgba(24,24,27,0.22)",
          "dark": "0 24px 64px rgba(0,0,0,0.6), 0 0 0 1px rgba(255,255,255,0.06)"
        },
        "om-toast": {
          "light": "0 14px 36px -10px rgba(15,23,42,0.28), 0 0 0 1px rgba(15,23,42,0.07)",
          "dark": "0 14px 36px -10px rgba(0,0,0,0.65), 0 0 0 1px rgba(255,255,255,0.08)"
        },
        "om-ring": {
          "light": "0 0 0 1px #E4E4E9",
          "dark": "0 0 0 1px #2E2F35"
        }
      },
      "fontFamily": {
        "sans": [
          "Inter",
          "system-ui",
          "sans-serif"
        ],
        "mono": [
          "\"JetBrains Mono\"",
          "ui-monospace",
          "monospace"
        ]
      },
      "fontSize": {
        "title": [
          "20px",
          {
            "lineHeight": "28px",
            "fontWeight": "600",
            "letterSpacing": "-0.015em"
          }
        ],
        "strong": [
          "14px",
          {
            "lineHeight": "20px",
            "fontWeight": "600"
          }
        ],
        "text": [
          "14px",
          {
            "lineHeight": "20px",
            "fontWeight": "400"
          }
        ],
        "small": [
          "12px",
          {
            "lineHeight": "16px",
            "fontWeight": "400"
          }
        ],
        "code": [
          "12px",
          {
            "lineHeight": "20px",
            "fontWeight": "400"
          }
        ],
        "large-title": [
          "20px",
          {
            "lineHeight": "28px",
            "fontWeight": "600",
            "letterSpacing": "-0.02em"
          }
        ],
        "page-title-lg": [
          "20px",
          {
            "lineHeight": "28px",
            "fontWeight": "600",
            "letterSpacing": "-0.015em"
          }
        ],
        "page-title": [
          "20px",
          {
            "lineHeight": "28px",
            "fontWeight": "600",
            "letterSpacing": "-0.01em"
          }
        ],
        "section-title": [
          "14px",
          {
            "lineHeight": "20px",
            "fontWeight": "600"
          }
        ],
        "card-title": [
          "14px",
          {
            "lineHeight": "20px",
            "fontWeight": "600"
          }
        ],
        "body": [
          "14px",
          {
            "lineHeight": "20px",
            "fontWeight": "400"
          }
        ],
        "body-strong": [
          "14px",
          {
            "lineHeight": "20px",
            "fontWeight": "600"
          }
        ],
        "caption": [
          "12px",
          {
            "lineHeight": "16px",
            "fontWeight": "400"
          }
        ],
        "overline": [
          "12px",
          {
            "lineHeight": "16px",
            "fontWeight": "400",
            "letterSpacing": "0.02em"
          }
        ],
        "mono": [
          "12px",
          {
            "lineHeight": "20px",
            "fontWeight": "400"
          }
        ],
        "mono-small": [
          "12px",
          {
            "lineHeight": "20px",
            "fontWeight": "400"
          }
        ],
        "kbd": [
          "12px",
          {
            "lineHeight": "16px",
            "fontWeight": "400"
          }
        ]
      }
    }
  }
};
