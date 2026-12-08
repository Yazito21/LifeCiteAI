"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { LanguageToggle, ThemeToggle } from "@/components/language-provider";

export default function ForgotPasswordPage(){
  const [email,setEmail]=useState("");
  const [sent,setSent]=useState(false);
  const [loading,setLoading]=useState(false);
  const [error,setError]=useState("");

  async function submit(e:FormEvent<HTMLFormElement>){
    e.preventDefault(); setError(""); setLoading(true);
    const {error}=await supabase.auth.resetPasswordForEmail(email.trim(),{redirectTo:window.location.origin+"/update-password"});
    if(error) setError(error.message); else setSent(true);
    setLoading(false);
  }

  return <main className="relative isolate flex min-h-screen items-center justify-center overflow-hidden bg-[#071b14] px-4 pb-10 pt-28 sm:p-6">
    <div className="auth-topbar">
      <div className="lc-logo-tile inline-flex shrink-0 items-center rounded-xl px-3 py-2 shadow-[0_6px_20px_rgba(0,0,0,0.18)]"><img src="/lifewood-wordmark.svg" alt="Lifewood" className="h-6 w-auto object-contain sm:h-8"/></div>
      <div className="ml-auto flex items-center gap-2"><LanguageToggle /><ThemeToggle /></div>
    </div>
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 scale-110 bg-cover bg-center blur-md" style={{backgroundImage:"url('/login-bg.webp')"}}/>
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#071b14]/30 via-[#071b14]/35 to-[#061710]/70"/>
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-gradient-to-r from-transparent via-black/50 to-transparent"/>
    <div className="relative z-10 w-full max-w-md pb-4">
      <div className="mb-8 text-center">
        <h1 className="flex justify-center"><img src="/lifeciteai-logo.webp" alt="LifeCiteAI" className="lc-logo-3d h-auto w-[min(420px,82vw)]" /></h1>
        <h2 className="mt-5 text-2xl font-semibold tracking-tight text-white">Reset your password</h2>
        <p className="mt-2 text-sm font-bold leading-6 text-white/90">Enter your registered email address. If an account exists for that address, a password reset email will be sent.</p>
      </div>
      <div className="platform-card lc-card-3d p-7 sm:p-8">
        <Link href="/login" className="inline-flex items-center gap-2 text-sm font-semibold text-[var(--primary)] hover:underline"><ArrowLeft size={16}/> Back to sign in</Link>
        {error&&<div className="mt-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}
        {sent?<div className="mt-6 rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-800">If the account exists, a password reset email has been sent.</div>:
        <form onSubmit={submit} className="mt-6">
          <label className="block text-sm font-semibold">Email<input value={email} onChange={e=>setEmail(e.target.value)} type="email" required className="platform-input mt-2"/></label>
          <button disabled={loading} className="mt-5 w-full rounded-xl bg-[var(--primary)] px-4 py-3.5 text-sm font-semibold text-[var(--primary-foreground)] disabled:opacity-60">{loading?"Sending…":"Send reset link"}</button>
        </form>}
      </div>
    </div>
  </main>
}
