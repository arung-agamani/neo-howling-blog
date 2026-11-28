"use client"

import { useSearchParams } from "next/navigation"
import { useSession } from "next-auth/react"
import { redirect } from "next/navigation"
import Login from "./Login";

export default function RedirectWrapper() {
    const { status } = useSession()
    const searchParams = useSearchParams()
    const callbackUrl = searchParams.get("callbackUrl")
    const redirectTo = callbackUrl?.startsWith("/admin")
        ? callbackUrl
        : "/admin/main"

    if (status === "authenticated") {
        redirect(redirectTo);
    }

    return (<Login />)
}
