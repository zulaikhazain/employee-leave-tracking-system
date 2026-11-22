import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';

export async function updateSession(request: NextRequest) {
  let supabaseResponse = NextResponse.next({ request });

  const supabase = createServerClient (
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll () {
          return request.cookies.getAll ();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach (({ name, value}) =>
          request.cookies.set (name, value)
        );
        supabaseResponse = NextResponse.next ({ request });
        cookiesToSet.forEach (({ name, value, options }) =>
        supabaseResponse.cookies.set(name, value, options)
      );
        },
      },
    },
  );

  const { data: { user } } = await supabase.auth.getUser ();
  const pathname = request.nextUrl.pathname;
  const isLoginRoute = pathname.startsWith ('/login');

  if (!user && !isLoginRoute) {
    const url = request.nextUrl.clone ();
    url.pathname = '/login';
    return NextResponse.redirect(url);
  }

  if (user && (isLoginRoute || pathname ==='/')) {
    const url = request.nextUrl.clone ();
    url.pathname = '/dashboard';
    return NextResponse.redirect(url);
  }

  if (user) {
    const { data: profile } = await supabase
    .from('profiles')
    .select ('role')
    .eq ('id', user.id)
    .single ();

    const role = profile?.role;

    if (pathname.startsWith('/approvals') && role !== 'manager' && role !== 'hr_admin') {
      const url = request.nextUrl.clone ();
      url.pathname = '/dashboard';
      url.searchParams.set('error', 'unauthorized');
      return NextResponse.redirect(url);
    }

    if (pathname.startsWith('/admin') && role !== 'hr_admin') {
      const url = request.nextUrl.clone ();
      url.pathname = '/dashboard';
      url.searchParams.set ('error', 'unauthorized');
      return NextResponse.redirect(url);
    }
  }

  return supabaseResponse
}