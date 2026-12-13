import type { Metadata } from "next";
import { Landing } from "@/components/landing/landing";
import "@/components/landing/landing.css";

export const metadata: Metadata = {
  title: "the.syinfinity: perancang kahwin dengan RSVP dan kad jemputan",
  description: "Senarai semak, bajet, tetamu dengan RSVP dan kad jemputan digital, dikongsi berdua dengan pasangan. Percuma.",
  alternates: { canonical: "/" },
};

export default function LandingPage() {
  return <Landing />;
}
