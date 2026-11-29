import { NextResponse, type NextRequest } from "next/server";
import { jwtVerify } from "jose";

const PRO_COOKIE = "b2b_session";

function secret(): Uint8Array | null {
  const raw = process.env.AUTH_SECRET;
  if (!raw || raw.length < 8) return null;
  return new TextEncoder().encode(raw);
}

// A valid pro session is simply a signature-valid b2b token in the b2b_session
// cookie. The portal is the cookie itself; the token carries no role. We sanity
// check the b2b shape (sub + email) to reject a retail token placed in this cookie.
type ProSession = { mustChangePassword: boolean };

async function readProSession(token: string): Promise<ProSession | null> {
  const key = secret();
  if (!key) return null;
  try {
    const { payload } = await jwtVerify(token, key);
    if (typeof payload.sub !== "string" || typeof payload.email !== "string") return null;
    return { mustChangePassword: payload.mustChangePassword === true };
  } catch {
    return null;
  }
}

/** Where a client still using the temporary password an admin gave them must go first. */
const CHANGE_PASSWORD_PATH = "/pro/change-password";

// Public pro routes: browsing the wholesale catalog needs no login.
// Prices are stripped server-side for anonymous visitors; everything else
// under /pro/* (cart, orders, quotes, invoices, account, proforma) stays gated.
function isPublicProPath(pathname: string): boolean {
  if (pathname === "/pro/login" || pathname.startsWith("/pro/login/")) return true;
  if (pathname === "/pro" || pathname === "/pro/products") return true;
  if (pathname.startsWith("/pro/products/")) return true;
  if (pathname === "/pro/marques" || pathname.startsWith("/pro/marques/")) return true;
  if (pathname === "/pro/categories" || pathname.startsWith("/pro/categories/")) return true;
  return false;
}

// The wholesale portal also answers on its own host (pro.lebakkaloriental.fr) once
// the retail shop moves elsewhere. On that host only the portal and the account
// pages that emails link to are served; everything else goes to the portal home,
// and nothing is indexed by search engines.
function isProHost(req: NextRequest): boolean {
  const raw = req.headers.get("x-forwarded-host") ?? req.headers.get("host") ?? req.nextUrl.host;
  return raw.split(",")[0].trim().toLowerCase().startsWith("pro.");
}

const PRO_HOST_SHARED_PATHS = [
  "/forgot-password",
  "/reset-password",
  "/set-password",
  "/verify-email",
  "/verify-pending",
  "/register/entreprise",
  "/contact",
  "/cgv",
  "/confidentialite",
  "/mentions-legales",
];

// The retail shop's address, for the "Espace particulier" button on the pro host.
const RETAIL_SITE_URL = process.env.RETAIL_SITE_URL || "https://lebakkaloriental.fr";

// Retail sign-in pages: on the pro host they lead to the retail shop itself.
const PRO_HOST_RETAIL_SIGN_IN = ["/login", "/register"];

function isProPath(pathname: string): boolean {
  return pathname === "/pro" || pathname.startsWith("/pro/");
}

function proHostServes(pathname: string): boolean {
  if (isProPath(pathname) || pathname.startsWith("/api/")) return true;
  return PRO_HOST_SHARED_PATHS.some((p) => pathname === p || pathname.startsWith(`${p}/`));
}

export async function middleware(req: NextRequest) {
  const proHost = isProHost(req);
  const finish = (res: NextResponse) => {
    if (proHost) res.headers.set("X-Robots-Tag", "noindex, nofollow");
    return res;
  };
  return finish(await route(req, proHost));
}

async function route(req: NextRequest, proHost: boolean): Promise<NextResponse> {
  const { pathname } = req.nextUrl;

  if (proHost && PRO_HOST_RETAIL_SIGN_IN.includes(pathname)) {
    return NextResponse.redirect(new URL("/", RETAIL_SITE_URL));
  }

  if (proHost && !proHostServes(pathname)) {
    const url = req.nextUrl.clone();
    url.pathname = "/pro";
    url.search = "";
    return NextResponse.redirect(url);
  }

  // Outside /pro the rest of the site is untouched.
  if (!isProPath(pathname)) {
    return NextResponse.next();
  }

  const token = req.cookies.get(PRO_COOKIE)?.value;
  const session = token ? await readProSession(token) : null;

  if (
    session?.mustChangePassword &&
    pathname !== CHANGE_PASSWORD_PATH &&
    !pathname.startsWith("/pro/login")
  ) {
    const url = req.nextUrl.clone();
    url.pathname = CHANGE_PASSWORD_PATH;
    url.search = "";
    return NextResponse.redirect(url);
  }

  if (isPublicProPath(pathname)) {
    return NextResponse.next();
  }

  if (!session) {
    const url = req.nextUrl.clone();
    url.pathname = "/pro/login";
    if (pathname && pathname !== "/pro") {
      url.searchParams.set("next", pathname);
    } else {
      url.searchParams.delete("next");
    }
    return NextResponse.redirect(url);
  }

  return NextResponse.next();
}

export const config = {
  // Every page (the pro host decides what it serves), but not build assets or files.
  matcher: ["/((?!_next/static|_next/image|favicon\\.ico|icon\\.png|.*\\.[a-zA-Z0-9]+$).*)"],
};
