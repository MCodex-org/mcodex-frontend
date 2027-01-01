import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import axios from "axios";
import toast from "react-hot-toast";
import { profileErrors } from "@/lib/profile";
import { useAuthStore } from "@/stores/authStore";
import ProfileSettings from "./ProfileSettings";
import { DesignerIdentity, DesignerSearch } from "./DesignerSearch";
import { Button } from "./ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogTitle } from "./ui/dialog";
import { Input } from "./ui/input";

export default function DesignerDialog({ item, action, close, onSaved }) {
  const { t } = useTranslation();
  const client = useQueryClient();
  const [draft, setDraft] = useState({ display_name: "", username: "" });
  const [target, setTarget] = useState(null);
  const [submitted, setSubmitted] = useState(false);
  const errors = submitted && !item ? profileErrors(draft) : {};
  const editing = action === "edit";
  const label = t(editing ? "staff.editDesigner" : item ? "staff.link" : "create_profile.create_profile");
  const { mutate, mutateAsync, isPending, error, reset } = useMutation({
    mutationFn: body => {
      const url = `${import.meta.env.VITE_SERVER_URL}/api/staff/designers`;
      if (editing) return axios.put(`${url}/${item.id}`, body);
      return item
        ? axios.put(`${url}/${item.id}/link`, {
          account_id: target.id, username: target.username,
          source_username: item.username, source_display_name: item.display_name,
        })
        : axios.post(url, { ...draft, display_name: draft.display_name.trim() });
    },
    onSuccess: ({ data }) => {
      toast.success(t("staff.saved"));
      if (editing && item.username !== data.data.username) {
        client.removeQueries({ queryKey: ["designer", item.username] });
      }
      if (target) {
        client.removeQueries({ queryKey: ["designer", target.username] });
        if (target.id === useAuthStore.getState().user) useAuthStore.getState().fetchProfile();
      }
      for (const key of ["staff", "designer", "designerSearch", "posts", "post", "postEditor", "dashboard", "forums"]) {
        client.invalidateQueries({ queryKey: [key] });
      }
      onSaved(data.data);
      close();
    },
    onError: err => {
      if (err.response?.data?.code === "FORBIDDEN") useAuthStore.getState().fetchProfile();
      if (item) client.invalidateQueries({ queryKey: ["staff", "designers"] });
    },
  });
  if (editing) {
    return (
      <Dialog open onOpenChange={open => { if (!open && !isPending) close(); }}>
        <DialogContent showCloseButton={!isPending} className="grid-cols-1 sm:max-w-4xl" aria-describedby={undefined}>
          <DialogTitle className="pr-6 wrap-anywhere">{label} · @{item.username}</DialogTitle>
          <ProfileSettings profile={item} saveDesigner={mutateAsync} />
        </DialogContent>
      </Dialog>
    );
  }
  const stale = item && error?.response?.status === 409;
  if (error?.response?.data?.code === "23505") errors.username = "browser.usernameTaken";
  function submit(event) {
    event.preventDefault();
    setSubmitted(true);
    if (isPending || stale || (item ? !target : Object.keys(profileErrors(draft)).length)) return;
    mutate();
  }

  return (
    <Dialog open onOpenChange={open => { if (!open && !isPending) close(); }}>
      <DialogContent showCloseButton={!isPending} className="grid-cols-1">
        <DialogTitle className="pr-6 wrap-anywhere">{label}{item && " · @" + item.username}</DialogTitle>
        <DialogDescription>{t(item ? "staff.linkHint" : "staff.createHint")}</DialogDescription>
        <form onSubmit={submit}>
          <fieldset className="grid min-w-0 gap-4" disabled={isPending}>
            {item ? target ? (
              <>
                <div className="flex items-center gap-3 rounded-lg border border-border p-3">
                  <DesignerIdentity profile={target} />
                  <Button type="button" variant="ghost" size="sm" className="ml-auto"
                    onClick={() => { setTarget(null); reset(); }}>{t("profile.reset")}</Button>
                </div>
                <p className="text-sm wrap-anywhere">{t("staff.linkConfirm", { source: item.username, target: target.username })}</p>
              </>
            ) : <DesignerSearch registered select={setTarget} /> : (
              ["display_name", "username"].map(key => (
                <label className="grid gap-1.5 text-sm font-medium" key={key}>
                  {t("gen." + key)}
                  <Input value={draft[key]} maxLength={30} autoComplete="off" aria-invalid={!!errors[key]}
                    onChange={event => {
                      const value = event.target.value;
                      setDraft({ ...draft, [key]: key === "username" ? value.toLowerCase() : value });
                      reset();
                    }} />
                  <span className={errors[key] ? "text-xs text-destructive" : "text-xs text-muted-foreground"}>
                    {t(errors[key] || (key === "username" ? "browser.usernameHelp" : "browser.nameLength"))}
                  </span>
                </label>
              ))
            )}
            {error && !errors.username && <p role="alert" className="text-sm text-destructive">{t(stale ? "staff.stale" : "staff.failed")}</p>}
            <DialogFooter>
              <Button type="button" variant="outline" onClick={close}>{t("browser.cancel")}</Button>
              <Button type="submit" disabled={stale || (item && !target)}>{label}</Button>
            </DialogFooter>
          </fieldset>
        </form>
      </DialogContent>
    </Dialog>
  );
}
