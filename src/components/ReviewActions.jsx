import { useState } from "react";
import { Check, Pencil, Trash2, X } from "lucide-react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useAuthStore } from "@/stores/authStore";
import StaffDialog from "./StaffDialog";
import { Button } from "./ui/button";

export function ReviewActions({ item, state, onDeleted }) {
  const { t } = useTranslation();
  const admin = useAuthStore(store => store.profile?.access?.admin);
  const [dialog, setDialog] = useState(null);
  // Keep the revision the reviewer saw, even if a background refresh changes the list.
  const open = action => setDialog({ action, item });
  return (
    <>
      <Button variant="outline" size="icon-sm" asChild>
        <Link to={`/editpost/${item.id}`} state={state} title={t("dashboard.edit_post")} aria-label={t("dashboard.edit_post")}><Pencil /></Link>
      </Button>
      {item.approval_status !== -1 && <Button variant="outline" size="sm" className="text-destructive hover:text-destructive" onClick={() => open("reject")}>
        <X />{t("staff.reject")}
      </Button>}
      {item.approval_status !== 1 && <Button size="sm" onClick={() => open("approve")}><Check />{t("staff.approve")}</Button>}
      {admin && <Button variant="ghost" size="icon-sm" className="text-destructive hover:bg-destructive/10 hover:text-destructive"
        title={t("dashboard.delete_post")} aria-label={t("dashboard.delete_post") + " · " + (item.title || item.id)}
        onClick={() => open("delete")}>
        <Trash2 />
      </Button>}
      {dialog && <StaffDialog {...dialog} section="posts" close={() => setDialog(null)} onDeleted={onDeleted} />}
    </>
  );
}
