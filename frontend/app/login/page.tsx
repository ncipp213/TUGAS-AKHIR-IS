"use client";
import { Suspense } from "react";
import HalamanLogin from "./login-client";
import { useSearchParams } from "next/navigation";

function LoginContent() {
  const searchParams = useSearchParams();
  const role = searchParams.get("role") || "admin"; 
  return <HalamanLogin role={role} />;
}

export default function Page() {
  return (
    <Suspense fallback={<div className="p-10 text-center">Memuat halaman login...</div>}>
      <LoginContent />
    </Suspense>
  );
}