/**
 * What a browser may do with the site's answers. Used by next.config.ts.
 *
 * The pages load nothing from other sites, so their policy is strict. Scripts
 * and styles inside the HTML are allowed: Next puts its page data there, and a
 * one-time code for each answer would mean no page could be saved in advance.
 */
type Rules = Record<string, string[]>;

const SELF = "'self'";
const INLINE = "'unsafe-inline'";

/** The comment toolbar Vercel adds to previews. Never on the live site. */
const TOOLBAR = "https://vercel.live";

const policy = (rules: Rules) => Object.entries(rules).map(([name, values]) => [name, ...values].join(" ")).join("; ");

export function pagePolicy({ dev = false, preview = false } = {}): string {
  const toolbar = preview ? [TOOLBAR] : [];
  return policy({
    "default-src": [SELF],
    "script-src": [SELF, INLINE, ...(dev ? ["'unsafe-eval'"] : []), ...toolbar],
    "style-src": [SELF, INLINE, ...toolbar],
    "img-src": [SELF, "data:", "blob:", ...toolbar],
    "font-src": [SELF, ...toolbar],
    "connect-src": [SELF, ...(dev ? ["ws:"] : []), ...toolbar],
    "frame-src": preview ? toolbar : ["'none'"],
    "object-src": ["'none'"],
    "base-uri": [SELF],
    "form-action": [SELF],
    "frame-ancestors": ["'none'"],
  });
}

/**
 * The dashboard talks to GitHub and Google Fonts, and that can change with a
 * Keystatic update, so what it loads is not limited here.
 */
const DASHBOARD_POLICY = policy({ "object-src": ["'none'"], "base-uri": [SELF], "frame-ancestors": ["'none'"] });

export function securityHeaders() {
  const dev = process.env.NODE_ENV === "development";
  const preview = process.env.VERCEL_ENV === "preview";
  const csp = (value: string) => [{ key: "Content-Security-Policy", value }];
  return [
    {
      source: "/:path*",
      headers: [
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "X-Frame-Options", value: "DENY" },
        { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()" },
      ],
    },
    {
      // The CV approval page sends stricter rules of its own (src/lib/cv-approval/handler.ts).
      source: "/((?!api/cv-request/approve).*)",
      headers: [
        { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        ...csp(pagePolicy({ dev, preview })),
      ],
    },
    // Later rules win over earlier ones.
    { source: "/keystatic/:path*", headers: csp(DASHBOARD_POLICY) },
    { source: "/api/keystatic/:path*", headers: csp(DASHBOARD_POLICY) },
    {
      // A new version of a video has a new address (src/lib/films.ts).
      source: "/films/:path*",
      headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }],
    },
  ];
}
