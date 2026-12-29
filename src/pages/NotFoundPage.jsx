import { Boxes, MessagesSquare } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { PostSearch } from "@/components/posts/PostSearch";
import { Button } from "@/components/ui/button";

const digits = [
  "10010 01110 10010",
  "10010 10001 10010",
  "10010 10001 10010",
  "11111 10001 11111",
  "00010 10001 00010",
  "00010 10001 00010",
  "00010 01110 00010",
];

function BlockNumber() {
  return (
    <svg viewBox="0 0 212 88" className="w-64 max-w-full sm:w-80" aria-hidden="true">
      {digits.map((row, y) => [...row].map((cell, x) => cell === "1" && (
        <g key={x} transform={`translate(${x * 12} ${y * 12})`}>
          <path d="M0 11h11l4 4H4Z" fill="#a13c0b" />
          <path d="M11 0l4 4v11l-4-4Z" fill="#d35818" />
          <rect width="11" height="11" fill={["#ff833e", "#ff9a54", "#f97632"][(x * 7 + y * 5) % 3]} />
        </g>
      )))}
    </svg>
  );
}

export default function NotFoundPage({ heading, back }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const title = heading || t("site.missing");
  return (
    <section className="mc-ui relative isolate grid min-h-[calc(100dvh-4rem)] place-items-center overflow-hidden px-5 py-16 text-center">
      <title>{"404 · " + title + " · MCodex"}</title>
      <div aria-hidden className="absolute inset-0 -z-10 bg-[radial-gradient(var(--color-border)_1px,transparent_1px)] [background-size:18px_18px] [mask-image:radial-gradient(ellipse_50%_55%_at_50%_35%,black,transparent)]" />
      <div className="grid w-full max-w-xl min-w-0 justify-items-center">
        <BlockNumber />
        <h1 className="mt-8 text-3xl font-bold tracking-tight text-balance sm:text-4xl">
          <span className="sr-only">404 </span>{title}
        </h1>
        <p className="mt-3 mb-7 max-w-md text-sm leading-relaxed text-pretty text-muted-foreground sm:text-base">
          {t("site.missingHint")}
        </p>
        <PostSearch titleOnly onSearch={({ search }) => navigate({ pathname: "/posts", search: new URLSearchParams({ search }).toString() })} />
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          {back || <Button asChild><Link to="/posts"><Boxes />{t("gen.posts")}</Link></Button>}
          <Button asChild variant="outline"><Link to="/forums"><MessagesSquare />{t("browser.forums")}</Link></Button>
        </div>
      </div>
    </section>
  );
}
