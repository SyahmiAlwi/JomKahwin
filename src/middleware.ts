import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

export async function middleware(request: NextRequest) {
    // Supabase sends OAuth results to the Site URL root when the redirect isn't allow-listed
    // (or on errors). Forward a code to the callback and an error to the login page.
    const { pathname, searchParams } = request.nextUrl;
    if (pathname === "/" && (searchParams.has("code") || searchParams.has("error"))) {
        const url = request.nextUrl.clone();
        if (searchParams.has("code")) {
            url.pathname = "/auth/callback";
        } else {
            url.pathname = "/login";
            url.search = "";
            url.searchParams.set("error", searchParams.get("error_code") ?? searchParams.get("error") ?? "auth");
        }
        return NextResponse.redirect(url);
    }

    let response = NextResponse.next({
        request: {
            headers: request.headers,
        },
    });

    const supabase = createServerClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
        {
            cookies: {
                getAll() {
                    return request.cookies.getAll();
                },
                setAll(cookiesToSet) {
                    cookiesToSet.forEach(({ name, value, options }) =>
                        request.cookies.set(name, value)
                    );
                    response = NextResponse.next({
                        request: {
                            headers: request.headers,
                        },
                    });
                    cookiesToSet.forEach(({ name, value, options }) =>
                        response.cookies.set(name, value, options)
                    );
                },
            },
        }
    );

    const {
        data: { user },
    } = await supabase.auth.getUser();

    if (request.nextUrl.pathname.startsWith("/dashboard") && !user) {
        return NextResponse.redirect(new URL("/login", request.url));
    }

    // "/" is the public landing page; signed-in users go straight to their planner.
    if (request.nextUrl.pathname === "/" && user) {
        return NextResponse.redirect(new URL("/dashboard", request.url));
    }

    if (request.nextUrl.pathname.startsWith("/login") && user) {
        return NextResponse.redirect(new URL("/dashboard", request.url));
    }

    return response;
}

export const config = {
    matcher: [
        "/((?!_next/static|_next/image|favicon.ico|kit/|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
    ],
};
