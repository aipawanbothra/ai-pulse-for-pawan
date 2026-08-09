"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

// Old route — redirect to the new master-login URL
export default function OldLoginRedirect() {
  const router = useRouter();
  useEffect(() => {
    router.replace("/master-login");
  }, [router]);
  return null;
}
