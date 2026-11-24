import { NextResponse, type NextRequest } from "next/server";
import { regionFromCountryCode } from "./lib/geo-region";

/** Soft geo hint for first-visit boot; user preference still lives in localStorage. */
export const GEO_REGION_COOKIE = "drspeptide-region-geo";

export function middleware(request: NextRequest) {
  const response = NextResponse.next();
  const country = request.headers.get("x-vercel-ip-country") || "";
  const region = regionFromCountryCode(country);
  response.cookies.set(GEO_REGION_COOKIE, region, {
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
    sameSite: "lax",
  });
  return response;
}

export const config = {
  matcher: [
    /*
     * Run on pages/API, skip static assets.
     */
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|avif|mp4|css|js|mjs|map|woff2?|ttf|eot|ico)$).*)",
  ],
};
