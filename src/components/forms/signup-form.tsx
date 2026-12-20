"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";

export function SignupForm() {
  const router = useRouter();
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setLoading(true);
    const form = new FormData(e.currentTarget);
    const { error } = await authClient.signUp.email({
      name: String(form.get("name")),
      email: String(form.get("email")),
      password: String(form.get("password")),
    });
    setLoading(false);
    if (error) {
      setError(error.message ?? "Sign up failed");
      return;
    }
    router.push("/dashboard");
    router.refresh();
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-3">
      <input name="name" placeholder="Full name" required className="rounded-md border p-2" />
      <input name="email" type="email" placeholder="Email" required className="rounded-md border p-2" />
      <input
        name="password"
        type="password"
        placeholder="Password (min 10 characters)"
        minLength={10}
        required
        className="rounded-md border p-2"
      />
      {error && <p className="text-sm text-red-600">{error}</p>}
      <button disabled={loading} className="rounded-md bg-black p-2 text-white disabled:opacity-50">
        {loading ? "Creating..." : "Create account"}
      </button>
    </form>
  );
}