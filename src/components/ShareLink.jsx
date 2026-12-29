import { useState } from "react";
import { Share2 } from "lucide-react";
import { useTranslation } from "react-i18next";
import toast from "react-hot-toast";
import { Button } from "./ui/button";
import { Dialog, DialogContent, DialogTitle } from "./ui/dialog";
import { Input } from "./ui/input";

export function ShareLink({ url = window.location.href }) {
  const { t } = useTranslation();
  const [link, setLink] = useState("");

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(url);
      toast.success(t("post.link_copied"));
    } catch {
      setLink(url);
    }
  }

  return (
    <>
      <Button variant="outline" onClick={copyLink} aria-label={t("post.share")}>
        <Share2 /><span className="hidden sm:inline">{t("post.share")}</span>
      </Button>
      <Dialog open={!!link} onOpenChange={open => { if (!open) setLink(""); }}>
        <DialogContent aria-describedby={undefined}>
          <DialogTitle>{t("post.share")}</DialogTitle>
          <Input readOnly aria-label={t("post.share")} value={link} onFocus={event => event.target.select()} />
        </DialogContent>
      </Dialog>
    </>
  );
}
