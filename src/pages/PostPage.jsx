import { useTranslation } from "react-i18next";
import { useParams } from "react-router-dom";
import {
  DownloadPanel, PostDescription, PostDesigners, PostHeader, PostOutput, PostsLink, PostVersions,
} from "@/components/PostComponents";
import { PostGallery } from "@/components/posts/PostGallery";
import { PostArticle, PostPageFrame } from "@/components/posts/PostPageFrame";
import { useFetchPost } from "@/hooks/usePosts";

export default function PostPage() {
  const { t, i18n } = useTranslation();
  const { id } = useParams();
  const query = useFetchPost(id, i18n.resolvedLanguage);
  const post = query.data;
  const title = post?.translation?.title ?? t("gen.posts");

  return (
    <PostPageFrame query={query} back={<PostsLink />}>
      {post && (
        <PostArticle key={id} title={title} header={<PostHeader post={post} />} sidebar={
          <>
            <PostDesigners post={post} />
            <PostOutput output={post.translation?.output} />
            <PostVersions versions={post.versions} />
            <DownloadPanel post={post} />
          </>
        }>
          <PostGallery images={post.image_urls} videos={post.video_urls} title={title} />
          <PostDescription translation={post.translation} />
        </PostArticle>
      )}
    </PostPageFrame>
  );
}
