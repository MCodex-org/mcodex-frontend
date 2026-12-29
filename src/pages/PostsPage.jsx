import { useTranslation } from "react-i18next";
import { PostBrowser } from "@/components/posts/PostBrowser";

export default function PostsPage() {
  const { t } = useTranslation();
  return (
    <PostBrowser renderHeader={search => (
      <div className="posts-hero">
        <title>{t("home.explore_posts") + " · MCodex"}</title>
        <div className="page-width flex min-h-48 flex-col justify-center gap-6 py-9 sm:min-h-60">
          <h1 className="text-4xl font-bold tracking-[-0.045em] sm:text-5xl">
            {t("home.explore_posts")}<span aria-hidden className="ml-1 inline-block size-[0.17em] bg-primary" />
          </h1>
          {search}
        </div>
      </div>
    )} />
  );
}
