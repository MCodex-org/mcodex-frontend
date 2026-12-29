import { useState } from "react";
import { Check, Pencil, X } from "lucide-react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import StaffDialog from "./StaffDialog";
import { Button } from "./ui/button";

export function ReviewActions({ item, state }) {
  const { t } = useTranslation();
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
      {dialog && <StaffDialog {...dialog} section="posts" close={() => setDialog(null)} />}
    </>
  );
}
