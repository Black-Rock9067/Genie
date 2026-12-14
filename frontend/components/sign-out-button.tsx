"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/client";

export function SignOutButton({ children = "Sign out" }: { children?: React.ReactNode }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  return (
    <Button
      variant="outline"
      loading={loading}
      onClick={async () => {
        setLoading(true);
        await createClient().auth.signOut();
        router.push("/");
        router.refresh();
      }}
    >
      {children}
    </Button>
  );
}
