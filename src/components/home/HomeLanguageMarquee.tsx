import { Link } from "react-router-dom";
import { ArrowRight, Sparkles } from "lucide-react";

const messages = [
  {
    language: "Kiswahili",
    text: "Karibu Botvio! Chagua kifurushi chako ili kufurahia ishara za soko, uchanganuzi wa AI na zana za biashara.",
  },
  {
    language: "Español",
    text: "¡Bienvenido a Botvio! Suscríbete para disfrutar de señales de mercado, análisis con IA y herramientas de trading.",
  },
];

function MessageGroup({ duplicate = false }: { duplicate?: boolean }) {
  return (
    <div className={`home-welcome-group flex shrink-0 items-center gap-8 pr-8 ${duplicate ? "home-welcome-duplicate" : ""}`}>
      {messages.map((message) => (
        <span key={message.language} className="flex items-center gap-2 whitespace-nowrap text-xs sm:text-sm">
          <span className="font-black uppercase tracking-[0.14em] text-primary">{message.language}</span>
          <span className="text-foreground/90">{message.text}</span>
          <span className="h-1.5 w-1.5 rounded-full bg-warning" />
        </span>
      ))}
    </div>
  );
}

export function HomeLanguageMarquee() {
  return (
    <section aria-label="Swahili and Spanish welcome" className="border-b border-border/50 bg-card/40" data-testid="home-language-marquee">
      <div className="container mx-auto flex items-center gap-3 px-4 py-3">
        <div className="hidden shrink-0 items-center gap-2 text-[10px] font-black uppercase tracking-[0.18em] text-primary sm:flex">
          <Sparkles className="h-3.5 w-3.5" />
          Karibu · Bienvenido
        </div>
        <div className="min-w-0 flex-1 overflow-hidden">
          <p className="sr-only">Karibu Botvio! Chagua kifurushi chako ili kufurahia ishara za soko, uchanganuzi wa AI na zana za biashara. ¡Bienvenido a Botvio! Suscríbete para disfrutar de señales de mercado, análisis con IA y herramientas de trading.</p>
          <div className="home-welcome-track flex w-max" aria-hidden="true">
            <MessageGroup />
            <MessageGroup duplicate />
          </div>
        </div>
        <Link to="/choose-plan" className="inline-flex shrink-0 items-center gap-1 rounded-full bg-primary px-3 py-1.5 text-[10px] font-black text-primary-foreground transition hover:bg-primary/90 sm:px-4 sm:text-xs">
          Subscribe <ArrowRight className="h-3 w-3" />
        </Link>
      </div>
    </section>
  );
}
