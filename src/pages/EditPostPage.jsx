import { Link, useLocation, useParams, useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { TriangleAlert } from "lucide-react";
import EditPost from "@/components/EditPost";
import { Button } from "@/components/ui/button";
import { Loading } from "@/components/ui/loading";
import { usePostEditor } from "@/hooks/usePosts";

export default function EditPostPage({ files }) {
  const { t } = useTranslation();
  const { id, lang } = useParams();
  const [params] = useSearchParams();
  const { state } = useLocation();
  const dashboard = state?.staffSearch !== undefined ? "/staff" + state.staffSearch : "/dashboard" + (state?.dashboardSearch ?? "");
  const { data, isPending, error, refetch } = usePostEditor(id);
  if (isPending) return <Loading className="min-h-[calc(100dvh-4rem)] bg-background" />;
  if (!data) {
    const missing = [403, 404].includes(error?.response?.status);
    return (
      <div role="alert" className="mc-ui grid min-h-[calc(100dvh-4rem)] place-content-center justify-items-center gap-4 bg-background text-foreground">
        <TriangleAlert className="size-8 text-muted-foreground" />
        <h1 className="text-xl font-semibold">{t(missing ? "browser.postMissing" : "browser.postFailed")}</h1>
        {!missing && <Button onClick={() => refetch()}>{t("browser.retry")}</Button>}
        <Button variant="outline" asChild><Link to={dashboard}>{t(state?.staffSearch !== undefined ? "staff.title" : "gen.dashboard")}</Link></Button>
      </div>
    );
  }
  return <EditPost key={id} post={data} requested={lang ?? params.get("lang")} dashboard={dashboard} files={files}
    openGenerator={files && state?.generateImages} />;
}
