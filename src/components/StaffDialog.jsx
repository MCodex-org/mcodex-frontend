import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import axios from "axios";
import toast from "react-hot-toast";
import { clearDeletedPost } from "@/hooks/usePosts";
import { useAuthStore } from "@/stores/authStore";
import { Button } from "./ui/button";
import { Checkbox } from "./ui/checkbox";
import { Dialog, DialogContent, DialogTitle, DialogDescription, DialogFooter } from "./ui/dialog";
import { Textarea } from "./ui/textarea";

const choices = ["post_moderator", "forum_moderator", "admin"];

export default function StaffDialog({ section, action, item, close, onDeleted }) {
  const { t } = useTranslation();
  const client = useQueryClient();
  const [reason, setReason] = useState("");
  const [roles, setRoles] = useState(item.roles);
  const review = section === "posts";
  const deleting = review && action === "delete";
  const label = t(deleting ? "dashboard.delete_post" : "staff." + action);
  const verification = action === "verify" || action === "unverify";
  const { mutate, isPending, error } = useMutation({
    mutationFn: () => {
      const url = `${import.meta.env.VITE_SERVER_URL}/api/staff/${section}/${encodeURIComponent(item.id)}`;
      if (deleting) return axios.delete(url, { data: { revision: item.revision } });
      const changes = review ? { revision: item.revision } : { access_version: item.access_version };
      if (review) {
        changes.status = action === "approve" ? "approved" : "rejected";
        changes.reason = reason;
      } else if (verification) {
        changes.verified = action === "verify";
      } else if (action === "roles") {
        changes.roles = roles;
      } else {
        changes.banned = action === "ban";
      }
      return axios.put(url, changes);
    },
    onSuccess: () => {
      if (deleting) {
        onDeleted?.();
        clearDeletedPost(client, item.id);
      } else if (review) {
        for (const queryKey of [["posts"], ["dashboard"], ["post", item.id], ["postEditor", item.id], ["downloads", item.id], ["forums"]]) {
          client.invalidateQueries({ queryKey });
        }
      } else if (verification) {
        for (const queryKey of [["designer", item.username], ["post"], ["posts"]]) {
          client.invalidateQueries({ queryKey });
        }
      }
      toast.success(t(deleting ? "browser.deleted" : "staff.saved"));
      close();
    },
    onError: error => {
      if (review && error.response?.status === 409) client.invalidateQueries({ queryKey: ["post", item.id] });
      if (error.response?.data?.code === "FORBIDDEN") useAuthStore.getState().fetchProfile();
    },
    onSettled: (_, error) => {
      if (!deleting || error) return client.invalidateQueries({ queryKey: ["staff", section] });
    },
  });
  const stale = error?.response?.status === 409;
  const unchanged = action === "roles" && choices.every(role => item.roles.includes(role) === roles.includes(role));
  return (
    <Dialog open onOpenChange={open => { if (!open && !isPending) close(); }}>
      <DialogContent showCloseButton={!isPending} className="grid-cols-1">
        <DialogTitle className="pr-6 wrap-anywhere">{label} · {review ? item.title || item.id : "@" + item.username}</DialogTitle>
        <DialogDescription className="wrap-anywhere">{deleting
          ? t("staff.deleteHint", { username: item.username })
          : t("staff." + action + "Hint")}</DialogDescription>
        {action === "reject" && (
          <Textarea aria-label={t("staff.reason")} placeholder={t("staff.reason")} rows={4}
            value={reason} onChange={event => setReason(event.target.value)} maxLength={1000} disabled={isPending} />
        )}
        {action === "roles" && (
          <div className="divide-y divide-border rounded-xl border border-border">
            {choices.map(role => (
              <label key={role} className="flex cursor-pointer items-center gap-3 p-3 text-sm font-medium">
                <Checkbox checked={roles.includes(role)} disabled={isPending}
                  onCheckedChange={checked => setRoles(checked ? [...roles, role] : roles.filter(value => value !== role))} />
                {t("staff." + role)}
              </label>
            ))}
          </div>
        )}
        {error && <p role="alert" className="text-sm text-destructive">{t(stale ? "staff.stale" : deleting ? "browser.deleteFailed" : "staff.failed")}</p>}
        <DialogFooter>
          <Button variant="outline" disabled={isPending} onClick={close}>{t("browser.cancel")}</Button>
          <Button disabled={isPending || stale || unchanged || (action === "reject" && !reason.trim())} onClick={() => mutate()}
            className={["reject", "ban", "delete"].includes(action) ? "bg-red-600 text-white hover:bg-red-700" : ""}>
            {action === "roles" ? t("profile.save_changes") : label}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
