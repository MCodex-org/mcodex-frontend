import { useState } from "react";
import { Camera, Check, Pencil, Star, Trash2, X } from "lucide-react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import toast from "react-hot-toast";
import { uploadRules } from "@/lib/createPost";
import { usePostRecommendation } from "@/hooks/usePosts";
import { useAuthStore } from "@/stores/authStore";
import StaffDialog from "./StaffDialog";
import { Button } from "./ui/button";

export function ReviewActions({ item, state, onDeleted }) {
  const { t } = useTranslation();
  const admin = useAuthStore(store => store.profile?.access?.admin);
  const [dialog, setDialog] = useState(null);
  const { mutate, isPending } = usePostRecommendation(item.id);
  const generateLabel = t("compose.generateImages");
  const canGenerate = item.can_generate_images ?? (item.schem_urls?.length > 0 && item.image_urls?.length < uploadRules.images.limit);
  const starLabel = t(item.recommended ? "staff.unrecommend" : "staff.recommend");
  function toggleRecommendation() {
    mutate({ recommended: !item.recommended, revision: item.revision }, {
      onSuccess: saved => toast.success(t(saved.recommended ? "staff.recommended" : "staff.unrecommended")),
      onError: error => toast.error(t(error.response?.status === 409 ? "staff.postChanged" : "staff.failed")),
    });
  }

  // Keep the revision the reviewer saw, even if a background refresh changes the list.
  const open = action => setDialog({ action, item });
  return (
    <>
      <Button variant="outline" size="icon-sm" disabled={isPending} onClick={toggleRecommendation}
        title={starLabel} aria-label={starLabel + " · " + (item.title || item.id)} aria-pressed={item.recommended}
        className="text-muted-foreground hover:text-highlight aria-pressed:border-primary/50 aria-pressed:bg-primary/10 aria-pressed:text-highlight">
        <Star fill={item.recommended ? "currentColor" : "none"} />
      </Button>
      <Button variant="outline" size="icon-sm" asChild>
        <Link to={`/editpost/${item.id}`} state={state} title={t("dashboard.edit_post")} aria-label={t("dashboard.edit_post")}><Pencil /></Link>
      </Button>
      {canGenerate ? (
        <Button variant="outline" size="icon-sm" asChild>
          <Link to={`/editpostfiles/${item.id}`} state={{ ...state, generateImages: true }}
            title={generateLabel} aria-label={generateLabel + " · " + (item.title || item.id)}><Camera /></Link>
        </Button>
      ) : (
        <Button variant="outline" size="icon-sm" disabled aria-label={generateLabel}><Camera /></Button>
      )}
      {item.approval_status !== -1 && <Button variant="outline" size="sm" className="text-destructive hover:text-destructive" onClick={() => open("reject")}>
        <X className="max-[400px]:hidden" />{t("staff.reject")}
      </Button>}
      {item.approval_status !== 1 && <Button size="sm" onClick={() => open("approve")}><Check className="max-[400px]:hidden" />{t("staff.approve")}</Button>}
      {admin && <Button variant="ghost" size="icon-sm" className="text-destructive hover:bg-destructive/10 hover:text-destructive"
        title={t("dashboard.delete_post")} aria-label={t("dashboard.delete_post") + " · " + (item.title || item.id)}
        onClick={() => open("delete")}>
        <Trash2 />
      </Button>}
      {dialog && <StaffDialog {...dialog} section="posts" close={() => setDialog(null)} onDeleted={onDeleted} />}
    </>
  );
}
