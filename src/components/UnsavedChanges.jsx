import { useEffect } from "react";
import { useBlocker } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Button } from "./ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogTitle } from "./ui/dialog";

export function UnsavedChanges({ dirty, hint = "browser.discardHint", pending = false }) {
  const { t } = useTranslation();
  const blocker = useBlocker(dirty);
  useEffect(() => {
    if (!dirty) return;
    const warn = event => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  return blocker.state === "blocked" && (
    <Dialog open onOpenChange={open => { if (!open) blocker.reset(); }}>
      <DialogContent>
        <DialogTitle>{t("browser.discardTitle")}</DialogTitle>
        <DialogDescription>{t(hint)}</DialogDescription>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={blocker.reset}>{t("browser.cancel")}</Button>
          <Button type="button" disabled={pending} onClick={blocker.proceed}>{t("browser.discard")}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
