import { useState } from "react";
import axios from "axios";
import { useQuery } from "@tanstack/react-query";
import { Navigate, useLocation, useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Search, TriangleAlert } from "lucide-react";
import NotFoundPage from "./NotFoundPage";
import { PostsLink } from "@/components/PostComponents";
import { ShareLink } from "@/components/ShareLink";
import { ProfileHeader } from "@/components/ProfileComponents";
import { PostBrowser } from "@/components/posts/PostBrowser";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Loading } from "@/components/ui/loading";

async function fetchDesigner(username, signal) {
  const { data } = await axios.get(
    `${import.meta.env.VITE_SERVER_URL}/api/profiles/u/${encodeURIComponent(username)}`, { signal }
  );
  if (!data.success || !data.data?.id) throw new Error("Missing designer profile");
  return data.data;
}

function DesignerHeader({ profile, search }) {
  const { t } = useTranslation();
  const [searchOpen, setSearchOpen] = useState(false);
  const searchLabel = t("browser.searchDesigner", { username: profile.username });
  return (
    <ProfileHeader profile={profile}>
      <title>{(profile.display_name || profile.username) + " (@" + profile.username + ") · MCodex"}</title>
      <Dialog open={searchOpen} onOpenChange={setSearchOpen}>
        <DialogTrigger asChild>
          <Button variant="outline" size="icon" aria-label={searchLabel} title={searchLabel}><Search /></Button>
        </DialogTrigger>
        <DialogContent aria-describedby={undefined} className="grid-cols-1 px-3 sm:px-6" onSubmit={() => setSearchOpen(false)}>
          <DialogTitle className="pr-8 wrap-anywhere">{searchLabel}</DialogTitle>
          {search}
        </DialogContent>
      </Dialog>
      <ShareLink url={window.location.origin + window.location.pathname} />
    </ProfileHeader>
  );
}

export default function ProfilePage() {
  const { t } = useTranslation();
  const { username } = useParams();
  const { search, state } = useLocation();
  const { data: profile, isPending, isFetchedAfterMount, error, refetch } = useQuery({
    queryKey: ["designer", username],
    queryFn: ({ signal }) => fetchDesigner(username, signal),
    staleTime: 0,
    retry: (failures, error) => error.response?.status !== 404 && failures < 1,
  });

  if (!profile || error?.response?.status === 404) {
    if (error?.response?.status === 404) return <NotFoundPage heading={t("profile.not_found")} back={<PostsLink />} />;
    return (
      <div className="mc-ui posts-browser grid min-h-[calc(100dvh-4rem)] place-items-center bg-background px-4 text-foreground">
        {isPending ? <Loading /> : (
          <div role="alert" className="grid justify-items-center gap-4 text-center">
            <TriangleAlert className="size-8 text-muted-foreground" />
            <h1 className="text-xl font-semibold">{t("browser.profileFailed")}</h1>
            <Button onClick={() => refetch()}>{t("browser.retry")}</Button>
            <PostsLink />
          </div>
        )}
      </div>
    );
  }

  if (profile.username !== username && isFetchedAfterMount && !error) {
    return <Navigate replace to={{ pathname: "/u/" + profile.username, search }} state={state} />;
  }
  return (
    <PostBrowser key={profile.id} designerId={profile.id}
      renderHeader={search => <DesignerHeader profile={profile} search={search} />} />
  );
}
