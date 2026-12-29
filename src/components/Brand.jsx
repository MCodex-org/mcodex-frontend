import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";

export function Brand({ compact = true }) {
  return (
    <Link to="/posts" className="inline-flex shrink-0 items-center gap-2.5 text-xl max-[360px]:gap-1 max-[360px]:text-base font-bold tracking-tight text-foreground sm:text-[23px]">
      <svg viewBox="0 0 32 34" className="size-8 max-[360px]:size-6" aria-hidden="true">
        <path fill="#ffa461" d="M16 0 31 8 16 16 1 8z" />
        <path fill="#ff8038" d="M1 10 15 17.5V34L1 26.5z" />
        <path fill="#ed5c1c" d="M17 17.5 31 10v16.5L17 34z" />
        <path fill="#080808" d="m5 17 2.4 1.25v7L5 24zm4.5 2.4 2.4 1.25v7l-2.4-1.25zM21 20l6-3.2v2.8l-3.5 1.9v3.8l3.5-1.9v2.8l-6 3.2z" />
      </svg>
      <span className={compact ? "max-[380px]:sr-only" : undefined}>MCodex</span>
    </Link>
  );
}

export function DiscordLink() {
  const { t } = useTranslation();
  return (
    <a href={import.meta.env.VITE_DISCORD_INVITE_URL} aria-label={t("gen.discord_server")}
      title={t("gen.discord_server")} className="grid size-9 place-items-center rounded-lg text-foreground/80 hover:bg-accent hover:text-foreground">
      <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" fill="currentColor" aria-hidden="true" viewBox="0 0 16 16">
      <path d="M13.545 2.907a13.2 13.2 0 0 0-3.257-1.011.05.05 0 0 0-.052.025c-.141.25-.297.577-.406.833a12.2 12.2 0 0 0-3.658 0 8 8 0 0 0-.412-.833.05.05 0 0 0-.052-.025c-1.125.194-2.22.534-3.257 1.011a.04.04 0 0 0-.021.018C.356 6.024-.213 9.047.066 12.032q.003.022.021.037a13.3 13.3 0 0 0 3.995 2.02.05.05 0 0 0 .056-.019q.463-.63.818-1.329a.05.05 0 0 0-.01-.059l-.018-.011a9 9 0 0 1-1.248-.595.05.05 0 0 1-.02-.066l.015-.019q.127-.095.248-.195a.05.05 0 0 1 .051-.007c2.619 1.196 5.454 1.196 8.041 0a.05.05 0 0 1 .053.007q.121.1.248.195a.05.05 0 0 1-.004.085 8 8 0 0 1-1.249.594.05.05 0 0 0-.03.03.05.05 0 0 0 .003.041c.24.465.515.909.817 1.329a.05.05 0 0 0 .056.019 13.2 13.2 0 0 0 4.001-2.02.05.05 0 0 0 .021-.037c.334-3.451-.559-6.449-2.366-9.106a.03.03 0 0 0-.02-.019m-8.198 7.307c-.789 0-1.438-.724-1.438-1.612s.637-1.613 1.438-1.613c.807 0 1.45.73 1.438 1.613 0 .888-.637 1.612-1.438 1.612m5.316 0c-.788 0-1.438-.724-1.438-1.612s.637-1.613 1.438-1.613c.807 0 1.451.73 1.438 1.613 0 .888-.631 1.612-1.438 1.612"/>
          </svg>
    </a>
  );
}
