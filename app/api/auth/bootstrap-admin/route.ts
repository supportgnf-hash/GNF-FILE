import { NextResponse } from "next/server"
import { createServiceRoleClient } from "@/lib/supabase/service-role"
import { createClient } from "@/lib/supabase/server"

export async function POST() {
  const sessionClient = await createClient()
  const { data: { user }, error: userError } = await sessionClient.auth.getUser()
  if (userError || !user) return NextResponse.json({ error: "Sign in required." }, { status: 401 })

  const allowedUserIds = (process.env.SUPER_ADMIN_USER_IDS || "").split(",").map((id) => id.trim().toLowerCase()).filter(Boolean)
  if (!allowedUserIds.includes(user.id.toLowerCase()) || !user.email_confirmed_at) {
    return NextResponse.json({ promoted: false })
  }

  try {
    const adminClient = createServiceRoleClient()
    const { error } = await adminClient.auth.admin.updateUserById(user.id, {
      app_metadata: { ...user.app_metadata, role: "SUPER_ADMIN" },
    })
    if (error) return NextResponse.json({ error: "Admin provisioning failed." }, { status: 500 })
    return NextResponse.json({ promoted: true })
  } catch {
    return NextResponse.json({ error: "Admin provisioning is not configured." }, { status: 503 })
  }
}
