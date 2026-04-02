"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { authClient } from "@/lib/auth-client";

type Mode = "sign-in" | "sign-up";

const NAME_MIN_LENGTH = 2;
const NAME_MAX_LENGTH = 60;
const PASSWORD_MIN_LENGTH = 8;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validateName(value: string) {
  const trimmed = value.trim();

  if (trimmed.length < NAME_MIN_LENGTH) {
    return "Name must be at least 2 characters.";
  }

  if (trimmed.length > NAME_MAX_LENGTH) {
    return "Name must be 60 characters or less.";
  }

  return "";
}

function validateEmail(value: string) {
  const trimmed = value.trim().toLowerCase();

  if (!EMAIL_PATTERN.test(trimmed)) {
    return "Enter a valid email address.";
  }

  return "";
}

function validatePassword(value: string) {
  if (value.length < PASSWORD_MIN_LENGTH) {
    return "Password must be at least 8 characters.";
  }

  if (!/[A-Z]/.test(value)) {
    return "Password must include at least 1 uppercase letter.";
  }

  if (!/[a-z]/.test(value)) {
    return "Password must include at least 1 lowercase letter.";
  }

  if (!/\d/.test(value)) {
    return "Password must include at least 1 number.";
  }

  return "";
}

export function AuthForm({
  mode,
  callbackURL
}: {
  mode: Mode;
  callbackURL?: string;
}) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  const isSignUp = mode === "sign-up";

  return (
    <form
      className="space-y-4"
      onSubmit={async (event) => {
        event.preventDefault();
        setPending(true);
        setError("");

        try {
          const normalizedEmail = email.trim().toLowerCase();

          if (isSignUp) {
            const trimmedName = name.trim();
            const nameError = validateName(trimmedName);
            if (nameError) {
              setError(nameError);
              return;
            }

            const emailError = validateEmail(normalizedEmail);
            if (emailError) {
              setError(emailError);
              return;
            }

            const passwordError = validatePassword(password);
            if (passwordError) {
              setError(passwordError);
              return;
            }

            if (password !== confirmPassword) {
              setError("Passwords do not match.");
              return;
            }

            const result = await authClient.signUp.email({
              name: trimmedName,
              email: normalizedEmail,
              password,
              callbackURL: "/welcome"
            });

            if (result.error) {
              setError(result.error.message ?? "Could not create account.");
              return;
            }
          } else {
            const emailError = validateEmail(normalizedEmail);
            if (emailError) {
              setError(emailError);
              return;
            }

            const result = await authClient.signIn.email({
              email: normalizedEmail,
              password,
              callbackURL: callbackURL || "/dashboard",
              rememberMe: true
            });

            if (result.error) {
              setError(result.error.message ?? "Could not sign in.");
              return;
            }
          }

          router.push(isSignUp ? "/welcome" : callbackURL || "/dashboard");
          router.refresh();
        } catch (unknownError) {
          setError(
            unknownError instanceof Error
              ? unknownError.message
              : "Something went wrong."
          );
        } finally {
          setPending(false);
        }
      }}
    >
      {isSignUp ? (
        <label className="block">
          <div className="text-sm font-medium text-white">Name</div>
          <input
            type="text"
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="Your name"
            className="mt-2 w-full rounded-2xl border border-white/10 bg-white/5 px-3 py-3 text-sm text-white outline-none placeholder:text-zinc-500 focus:border-violet-400/50"
            minLength={NAME_MIN_LENGTH}
            maxLength={NAME_MAX_LENGTH}
            autoComplete="name"
            required
          />
        </label>
      ) : null}

      <label className="block">
        <div className="text-sm font-medium text-white">Email</div>
        <input
          type="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          placeholder="you@example.com"
          className="mt-2 w-full rounded-2xl border border-white/10 bg-white/5 px-3 py-3 text-sm text-white outline-none placeholder:text-zinc-500 focus:border-violet-400/50"
          autoComplete="email"
          required
        />
      </label>

      <label className="block">
        <div className="text-sm font-medium text-white">Password</div>
        <input
          type="password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          placeholder="At least 8 chars, with upper, lower, and number"
          className="mt-2 w-full rounded-2xl border border-white/10 bg-white/5 px-3 py-3 text-sm text-white outline-none placeholder:text-zinc-500 focus:border-violet-400/50"
          minLength={PASSWORD_MIN_LENGTH}
          autoComplete={isSignUp ? "new-password" : "current-password"}
          required
        />
      </label>

      {isSignUp ? (
        <label className="block">
          <div className="text-sm font-medium text-white">Confirm password</div>
          <input
            type="password"
            value={confirmPassword}
            onChange={(event) => setConfirmPassword(event.target.value)}
            placeholder="Re-enter your password"
            className="mt-2 w-full rounded-2xl border border-white/10 bg-white/5 px-3 py-3 text-sm text-white outline-none placeholder:text-zinc-500 focus:border-violet-400/50"
            minLength={PASSWORD_MIN_LENGTH}
            autoComplete="new-password"
            required
          />
        </label>
      ) : null}

      {isSignUp ? (
        <div className="rounded-2xl border border-white/10 bg-white/5 px-3 py-3 text-xs leading-5 text-zinc-300">
          Use a password with at least 8 characters, including an uppercase
          letter, a lowercase letter, and a number.
        </div>
      ) : null}

      {error ? (
        <div className="rounded-2xl border border-red-400/25 bg-red-500/10 px-3 py-3 text-sm text-red-100">
          {error}
        </div>
      ) : null}

      <button
        type="submit"
        disabled={pending}
        className="inline-flex w-full items-center justify-center rounded-2xl border border-violet-400/30 bg-[linear-gradient(135deg,rgba(139,92,246,0.30),rgba(34,211,238,0.12))] px-4 py-3 text-sm font-medium text-white shadow-[0_14px_34px_rgba(76,29,149,0.24)] transition hover:translate-y-[-1px] disabled:opacity-60"
      >
        {pending
          ? isSignUp
            ? "Creating account..."
            : "Signing in..."
          : isSignUp
            ? "Create account"
            : "Sign in"}
      </button>

      <div className="text-center text-sm text-zinc-300">
        {isSignUp ? "Already have an account?" : "Need an account?"}{" "}
        <Link
          href={isSignUp ? "/sign-in" : "/sign-up"}
          className="font-medium text-white underline-offset-4 hover:underline"
        >
          {isSignUp ? "Sign in" : "Create one"}
        </Link>
      </div>
    </form>
  );
}

