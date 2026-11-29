import { Great_Vibes, Playfair_Display } from "next/font/google";

/** Extra card fonts. Only the E-Kad routes import this file. */
export const ekadSkrip = Great_Vibes({ subsets: ["latin"], weight: "400", variable: "--font-ekad-skrip", display: "swap" });
export const ekadElegan = Playfair_Display({
  subsets: ["latin"],
  weight: ["400", "600"],
  style: ["normal", "italic"],
  variable: "--font-ekad-elegan",
  display: "swap",
});

export const ekadFontVars = `${ekadSkrip.variable} ${ekadElegan.variable}`;
