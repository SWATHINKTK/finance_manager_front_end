import { NextResponse, type NextRequest } from "next/server";

/**
 * Sends signed-out visitors to the login page before anything renders.
 * This is only a convenience: the API checks every request itself.
 */
export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const signedIn = request.cookies.has("fm_session");
  if (pathname === "/") return NextResponse.redirect(new URL("/dashboard", request.url));
  if (!signedIn && pathname !== "/login" && pathname !== "/signup" && pathname !== "/setup") {
    const url = new URL("/login", request.url);
    if (pathname !== "/dashboard") url.searchParams.set("next", pathname + search);
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}

export const config = { matcher: ["/((?!api|_next/static|_next/image|.*\\..*).*)"] };
