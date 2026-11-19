import { NextResponse, type NextRequest } from "next/server"
import { createClient } from "@/lib/supabase/server"

export async function POST(request: NextRequest) {
  const supabase = await createClient()
  const { error } = await supabase.auth.signOut()
  const destination = new URL(error ? "/auth/error?reason=signout" : "/login?signed_out=1", request.url)
  return NextResponse.redirect(destination, 303)
}
