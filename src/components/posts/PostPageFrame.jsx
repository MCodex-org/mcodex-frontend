import { TriangleAlert } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "../ui/button";
import { Loading } from "../ui/loading";
import NotFoundPage from "@/pages/NotFoundPage";

export function PostPageFrame({ query, back, children }) {
  const { t } = useTranslation();
  if (!children && query.error?.response?.status === 404) {
    return <NotFoundPage heading={t("browser.postMissing")} back={back} />;
  }

  return (
    <div className="mc-ui post-page min-h-[calc(100dvh-4rem)] bg-background text-foreground">
      {query.isPending ? <Loading className="min-h-[calc(100dvh-4rem)]" /> : children || (
        <div role="alert" className="grid min-h-[60vh] place-content-center justify-items-center gap-4">
          <TriangleAlert className="size-8 text-muted-foreground" />
          <h1 className="text-xl font-semibold">{t("browser.postFailed")}</h1>
          <Button onClick={() => query.refetch()}>{t("browser.retry")}</Button>
          {back}
        </div>
      )}
    </div>
  );
}

export function PostArticle({ title, header, sidebar, children }) {
  return (
    <article className="page-width pt-6 pb-16 sm:pt-8">
      <title>{title + " · MCodex"}</title>
      {header}
      <div className="flex flex-col gap-5 lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(330px,31%)] lg:items-start lg:gap-7">
        <div className="contents lg:grid lg:min-w-0 lg:grid-cols-1 lg:gap-6">{children}</div>
        <aside className="contents lg:grid lg:min-w-0 lg:grid-cols-1 lg:gap-5">{sidebar}</aside>
      </div>
    </article>
  );
}
