"use client";

/**
 * AdoptionForm — the single canonical adoption application form.
 *
 * Used by the /adopt page. Features:
 * - Deep-link prefill from ?pet=slug (breed, color, age, price)
 * - Draft autosave to localStorage (survives accidental closes)
 * - Success screen with a short reference number (ADP-XXXXXX)
 * - Email-app fallback surfaced as a button instead of a redirect
 */

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Heart, Loader2, CheckCircle2, Copy, Check, Mail, PawPrint, ArrowLeft, MessageCircle, Home, PartyPopper } from "lucide-react";
import { toast } from "sonner";
import type { ProductWithMedia } from "@/lib/types";

const DRAFT_KEY = "pawhaven:adoption-draft";

const emptyForm = {
  fullName: "",
  email: "",
  phone: "",
  location: "",
  petType: "",
  petColor: "",
  petAge: "",
  amount: "",
  experience: "",
  message: "",
};

type FormState = typeof emptyForm;

interface SubmitResult {
  ref: string;
  emailSent: boolean;
  emailFallback: string | null;
  petName: string | null;
}

export function AdoptionForm({ pet }: { pet?: ProductWithMedia | null }) {
  const [form, setForm] = useState<FormState>(emptyForm);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<SubmitResult | null>(null);
  const [copiedRef, setCopiedRef] = useState(false);

  // Restore any saved draft (personal details survive page closes)
  useEffect(() => {
    try {
      const raw = localStorage.getItem(DRAFT_KEY);
      if (raw) setForm((f) => ({ ...f, ...JSON.parse(raw) }));
    } catch {
      /* corrupt draft — ignore */
    }
  }, []);

  // Deep-link prefill: pet fields always follow the selected pet
  useEffect(() => {
    if (pet) {
      setForm((f) => ({
        ...f,
        petType: pet.breed || pet.category?.name || "",
        petColor: pet.color || "",
        petAge: pet.age || "",
        amount: pet.price ? String(pet.price) : "",
      }));
    }
  }, [pet]);

  // Debounced draft autosave (paused once submitted)
  useEffect(() => {
    if (result) return;
    const t = setTimeout(() => {
      try {
        localStorage.setItem(DRAFT_KEY, JSON.stringify(form));
      } catch {
        /* storage full/blocked — non-fatal */
      }
    }, 400);
    return () => clearTimeout(t);
  }, [form, result]);

  const set = (k: keyof FormState) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.fullName || !form.email || !form.location || !form.petType) {
      toast.error("Please fill in your name, email, location and the pet type.");
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch("/api/adoption", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, amount: form.amount === "" ? null : Number(form.amount), productId: pet?.id || null }),
      });
      if (!res.ok) throw new Error("Submission failed");
      const data = await res.json();
      setResult({
        ref: data.ref || "—",
        emailSent: Boolean(data.emailSent),
        emailFallback: data.emailFallback || null,
        petName: pet ? pet.name.split("—")[0].trim() : null,
      });
      try {
        localStorage.removeItem(DRAFT_KEY);
      } catch {}
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch {
      toast.error("Something went wrong. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  function copyRef() {
    navigator.clipboard
      .writeText(result?.ref || "")
      .then(() => {
        setCopiedRef(true);
        setTimeout(() => setCopiedRef(false), 2000);
      })
      .catch(() => toast.error("Couldn't copy"));
  }

  // ── Success screen ───────────────────────────────────────────
  if (result) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex flex-col items-center gap-5 rounded-3xl border bg-card p-8 text-center shadow-sm sm:p-12"
      >
        <motion.span
          initial={{ scale: 0.6, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: "spring", stiffness: 260, damping: 18, delay: 0.1 }}
          className="flex h-20 w-20 items-center justify-center rounded-full bg-primary/10 text-primary"
        >
          <CheckCircle2 className="h-10 w-10" />
        </motion.span>

        <div className="space-y-1.5">
          <h2 className="text-2xl font-bold sm:text-3xl" style={{ fontFamily: "var(--font-heading)" }}>
            Application Received{result.petName ? `, for ${result.petName}` : ""}!
          </h2>
          <p className="mx-auto max-w-md text-sm leading-relaxed text-muted-foreground">
            Thank you{form.fullName ? `, ${form.fullName.split(" ")[0]}` : ""}! An adoption counselor will
            reach out within 24 hours to talk about next steps. Keep your reference handy.
          </p>
        </div>

        {/* Reference number */}
        <div className="flex items-center gap-2 rounded-2xl border-2 border-dashed bg-muted/40 px-5 py-3">
          <span className="font-mono text-xl font-bold tracking-wider sm:text-2xl">{result.ref}</span>
          <button
            type="button"
            onClick={copyRef}
            className="flex h-9 w-9 items-center justify-center rounded-full border bg-background transition hover:bg-accent"
            aria-label="Copy reference number"
          >
            {copiedRef ? <Check className="h-4 w-4 text-green-600" /> : <Copy className="h-4 w-4" />}
          </button>
        </div>

        {/* What happens next */}
        <ol className="grid w-full gap-3 text-left sm:grid-cols-3">
          {[
            { icon: <CheckCircle2 className="h-4 w-4" />, t: "Application review", d: "We review your application within 24 hours." },
            { icon: <MessageCircle className="h-4 w-4" />, t: "Counselor call", d: "We call to chat about your home & lifestyle." },
            { icon: <Home className="h-4 w-4" />, t: "Meet & take home", d: "Meet your new friend and complete the adoption." },
          ].map((s, i) => (
            <li key={i} className="rounded-xl border bg-background p-3.5">
              <div className="mb-1.5 flex items-center gap-2 text-sm font-semibold">
                <span className="text-primary">{s.icon}</span>
                {i + 1}. {s.t}
              </div>
              <p className="text-xs leading-relaxed text-muted-foreground">{s.d}</p>
            </li>
          ))}
        </ol>

        <div className="flex flex-col items-center gap-2">
          {result.emailFallback ? (
            <a
              href={result.emailFallback}
              className="inline-flex items-center gap-2 rounded-full border px-5 py-2 text-sm font-medium text-primary transition hover:bg-primary/5"
            >
              <Mail className="h-4 w-4" /> Or send us a quick email about your application
            </a>
          ) : (
            <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <Mail className="h-3.5 w-3.5" /> We&apos;ve been notified by email.
            </p>
          )}
          <a
            href="/"
            className="mt-1 inline-flex items-center gap-2 rounded-full bg-primary px-6 py-2.5 text-sm font-semibold text-primary-foreground shadow-md transition-transform active:scale-95"
          >
            <ArrowLeft className="h-4 w-4" /> Back to browsing
          </a>
        </div>
      </motion.div>
    );
  }

  // ── Form ──────────────────────────────────────────────────────
  return (
    <form onSubmit={submit} className="space-y-6 rounded-3xl border bg-card p-6 shadow-sm sm:p-8">
      {/* About you */}
      <fieldset className="space-y-4">
        <legend className="mb-1 flex items-center gap-2 text-base font-bold">
          <Heart className="h-4 w-4 text-primary" /> About You
        </legend>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Full Name" required>
            <Input value={form.fullName} onChange={set("fullName")} placeholder="Jane Doe" required autoComplete="name" />
          </Field>
          <Field label="Email" required>
            <Input type="email" value={form.email} onChange={set("email")} placeholder="jane@example.com" required autoComplete="email" />
          </Field>
          <Field label="Phone">
            <Input type="tel" value={form.phone} onChange={set("phone")} placeholder="+1 555 000 0000" autoComplete="tel" />
          </Field>
          <Field label="Location" required>
            <Input value={form.location} onChange={set("location")} placeholder="City, Country" required autoComplete="address-level2" />
          </Field>
        </div>
      </fieldset>

      {/* Pet of interest */}
      <fieldset className="space-y-4">
        <legend className="mb-3 flex items-center gap-2 text-base font-bold">
          <PawPrint className="h-4 w-4 text-primary" /> The Pet You&apos;re Interested In
        </legend>
        <div className="grid gap-4 rounded-xl border bg-muted/30 p-4 sm:grid-cols-2">
          <Field label="Pet Type / Breed" required>
            <Input value={form.petType} onChange={set("petType")} placeholder="e.g. Golden Retriever" required />
          </Field>
          <Field label="Preferred Color">
            <Input value={form.petColor} onChange={set("petColor")} placeholder="e.g. Golden" />
          </Field>
          <Field label="Preferred Age">
            <Input value={form.petAge} onChange={set("petAge")} placeholder="e.g. Puppy (under 1 yr)" />
          </Field>
          <Field label="Budget (USD)">
            <Input type="number" min="0" value={form.amount} onChange={set("amount")} placeholder="e.g. 400" />
          </Field>
        </div>
        {pet && (
          <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <CheckCircle2 className="h-3.5 w-3.5 text-green-600" />
            Pre-filled from your selected pet — adjust anything you like.
          </p>
        )}
      </fieldset>

      {/* Experience */}
      <fieldset className="space-y-4">
        <legend className="mb-1 flex items-center gap-2 text-base font-bold">
          <PartyPopper className="h-4 w-4 text-primary" /> Your Experience
        </legend>
        <Field label="Your experience with this species (if any)">
          <Textarea
            value={form.experience}
            onChange={set("experience")}
            placeholder="Have you owned this type of pet before? Tell us about your experience…"
            rows={3}
          />
        </Field>
        <Field label="Additional message">
          <Textarea
            value={form.message}
            onChange={set("message")}
            placeholder="Anything else you'd like us to know about your home, family, or living situation…"
            rows={3}
          />
        </Field>
      </fieldset>

      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <Button
          type="submit"
          disabled={submitting}
          className="gap-2 rounded-full px-8 text-base shadow-md transition-transform active:scale-95"
        >
          {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Heart className="h-4 w-4" />}
          Submit Application
        </Button>
      </div>
      <p className="text-center text-[11px] text-muted-foreground">
        Your answers are saved on this device as you type, so an accidental refresh won&apos;t lose them.
      </p>
    </form>
  );
}

function Field({ label, required, children }: { label: string; required?: boolean; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <Label className="text-xs">
        {label}
        {required && <span className="text-destructive"> *</span>}
      </Label>
      {children}
    </div>
  );
}
