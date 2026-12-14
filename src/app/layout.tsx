import type { Metadata } from "next";
import { Bodoni_Moda, Montserrat } from "next/font/google";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AmbientAudio } from "@/components/vermillion/ambient-audio";
import { AnimatedCursor } from "@/components/vermillion/animated-cursor";
import { RouteReveal } from "@/components/vermillion/route-reveal";
import "./globals.css";
import "./app/dashboard.css";
import "./chronicle.css";

const montserrat = Montserrat({ subsets: ["latin"], variable: "--dashboard-sans" });
const bodoni = Bodoni_Moda({ subsets: ["latin"], style: "italic", variable: "--dashboard-italic" });

export const metadata: Metadata = {
  title: {
    default: "Vermillion — Toda eternidade começa com um nome",
    template: "%s · Vermillion",
  },
  description:
    "Vermillion é uma crônica de Vampiro: A Máscara (5ª edição) ambientada na Londres contemporânea de 2027, jogada por texto em um servidor de Discord. Este site é o arquivo digital da crônica: criação, progressão e publicação de personagens.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="pt-BR"
      data-scroll-behavior="smooth"
      className={`${montserrat.variable} ${bodoni.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <body className="min-h-full flex flex-col bg-background text-foreground font-sans">
        <TooltipProvider delayDuration={200}>
          <RouteReveal>{children}</RouteReveal>
        </TooltipProvider>
        <AmbientAudio />
        <AnimatedCursor />
      </body>
    </html>
  );
}
