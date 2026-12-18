"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";

export default function HomePage() {
  const router = useRouter();

  useEffect(() => {
    getCurrentUser().then((user) => {
      router.replace(user ? "/dashboard" : "/login");
    });
  }, [router]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#F5F6F8] dark:bg-[#0B0B0E]">
      <div className="h-8 w-8 rounded-full border-2 border-[#E60012] border-t-transparent animate-spin" />
    </div>
  );
}
