import { useEffect, useRef, useState } from "react";
import { UnsavedChanges } from "./UnsavedChanges";
import { useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { AtSign, Camera, Check, Eye, RotateCcw, Trash2, UserRound } from "lucide-react";
import toast from "react-hot-toast";
import { useAuthStore } from "@/stores/authStore";
import { profileChanges, profileErrors, profileFields } from "@/lib/profile";
import { cn } from "@/lib/utils";
import { UserAvatar, VerifiedBadge } from "./UserAvatar";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Spinner } from "./ui/spinner";
import { Textarea } from "./ui/textarea";

function ProfilePreview({ profile, draft, avatar, onAvatar, error }) {
  const { t } = useTranslation();
  const input = useRef(null);
  const name = draft.display_name.trim() || profile.display_name;

  function chooseFile(event) {
    const [file] = event.target.files;
    event.target.value = "";
    if (!file) return;
    if (!file.type.startsWith("image/") || !file.size || file.size > 20 * 1024 * 1024) {
      onAvatar(null, "browser.invalidImage");
      return;
    }
    onAvatar({ file, url: URL.createObjectURL(file) });
  }

  return (
    <section aria-label={t("browser.preview")} className="min-w-0 overflow-hidden rounded-2xl border border-border bg-card">
      <div className="posts-hero profile-preview-cover h-24 p-4 sm:h-36">
        <span className="inline-flex items-center gap-1.5 rounded-md border border-white/15 bg-black/65 px-2.5 py-1 text-xs font-medium text-white backdrop-blur-sm">
          <Eye className="size-3.5" />{t("browser.preview")}
        </span>
      </div>
      <div className="-mt-11 flex flex-col items-center px-5 pb-5 text-center sm:-mt-16 sm:px-6 sm:pb-7">
        <UserAvatar profile={{ ...profile, display_name: name, avatar_url: avatar?.remove ? null : profile.avatar_url }}
          previewUrl={avatar?.url} onPreviewError={() => onAvatar(null, "browser.invalidImage")}
          className="size-22 bg-muted ring-4 ring-card sm:size-32 [&_[data-slot=avatar-fallback]]:text-3xl" />
        <div className="mt-4 flex max-w-full items-center justify-center gap-1.5 text-xl font-bold tracking-tight sm:text-2xl">
          <span className="wrap-anywhere">{name}</span>
          {profile.verified && <VerifiedBadge className="size-5" />}
        </div>
        <span className="mt-0.5 max-w-full text-sm text-muted-foreground wrap-anywhere">@{draft.username || profile.username}</span>
        {draft.about.trim() && (
          <p className="mt-4 line-clamp-3 max-w-full text-sm leading-relaxed whitespace-pre-wrap text-foreground/85 wrap-anywhere">{draft.about}</p>
        )}
        <div className="mt-5 flex w-full flex-wrap items-center justify-center gap-2 border-t border-border pt-5 sm:mt-6 sm:pt-6">
          <input ref={input} type="file" hidden accept="image/*" onChange={chooseFile} />
          <Button type="button" variant="outline" onClick={() => input.current.click()}>
            <Camera />{t("profile.change_avatar")}
          </Button>
          {(profile.avatar_url || avatar) && (
            <Button type="button" variant="outline" size="icon"
              title={t(avatar ? "browser.undoAvatar" : "profile.remove_avatar")}
              aria-label={t(avatar ? "browser.undoAvatar" : "profile.remove_avatar")}
              className={!avatar && "text-destructive hover:text-destructive"}
              onClick={() => onAvatar(avatar ? null : { remove: true })}>
              {avatar ? <RotateCcw /> : <Trash2 />}
            </Button>
          )}
        </div>
        <p className={cn("mt-3 text-xs", error ? "text-destructive" : "text-muted-foreground")}
          role={error ? "alert" : "status"}>
          {t(error || (avatar?.remove ? "browser.removingAvatar" : "browser.avatarHint"))}
        </p>
      </div>
    </section>
  );
}

export default function ProfileSettings({ profile, saveDesigner }) {
  const { t } = useTranslation();
  const updateProfile = useAuthStore(state => state.updateProfile);
  const queryClient = useQueryClient();
  const [draft, setDraft] = useState(() => profileFields(profile));
  const [avatar, setAvatar] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const [touched, setTouched] = useState({});
  const changes = profileChanges(profile, draft, avatar);
  const dirty = Object.keys(changes).length > 0;
  const errors = profileErrors(draft);
  if (error === "browser.usernameTaken") errors.username = error;
  const avatarError = ["browser.invalidImage", "profile.error_avatar"].includes(error);

  useEffect(() => {
    if (avatar?.url) return () => URL.revokeObjectURL(avatar.url);
  }, [avatar]);

  function reset(saved) {
    setDraft(profileFields(saved));
    setAvatar(null);
    setError(null);
    setTouched({});
  }

  function field(key) {
    return {
      id: key, name: key, value: draft[key],
      "aria-invalid": Boolean(touched[key] && errors[key]),
      onBlur: () => setTouched(prev => ({ ...prev, [key]: true })),
      onChange: event => {
        const value = event.target.value;
        setDraft(prev => ({ ...prev, [key]: key === "username" ? value.toLowerCase() : value }));
        if (error === "browser.saveFailed" || (key === "username" && error === "browser.usernameTaken")) setError(null);
      },
    };
  }

  async function save(event) {
    event.preventDefault();
    if (!dirty || saving) return;
    setTouched({ display_name: true, username: true });
    const invalid = Object.keys(errors)[0];
    if (invalid) {
      event.currentTarget.elements.namedItem(invalid).focus();
      return;
    }
    const body = new FormData();
    for (const [key, value] of Object.entries(changes)) body.append(key, value);
    setSaving(true);
    const result = saveDesigner
      ? await saveDesigner(body).then(response => response.data, err => ({ success: false, code: err.response?.data?.code }))
      : await updateProfile(body);
    setSaving(false);
    if (!result.success) {
      if (result.code === "23505") setError("browser.usernameTaken");
      else if (saveDesigner && result.code === "PROFILE_NOT_FOUND") setError("staff.stale");
      else if (result.code === "INVALID_AVATAR") setError("browser.invalidImage");
      else if (result.code === "AVATAR_UPLOAD_FAILED") setError("profile.error_avatar");
      else setError("browser.saveFailed");
      return;
    }
    if (saveDesigner) return;
    reset(result.data);
    queryClient.removeQueries({ queryKey: ["designer", profile.username] });
    queryClient.setQueryData(["designer", result.data.username], result.data);
    for (const key of ["post", "posts"]) queryClient.invalidateQueries({ queryKey: [key] });
    toast.success(t("browser.profileSaved"));
  }

  return (
    <form noValidate onSubmit={save}>
      <UnsavedChanges dirty={dirty && !(saveDesigner && saving)} />
      <fieldset disabled={saving} className="grid min-w-0 grid-cols-1 items-start gap-5 md:grid-cols-[minmax(16rem,1fr)_minmax(0,1.8fr)] lg:gap-7">
        <ProfilePreview profile={profile} draft={draft} avatar={avatar} error={avatarError ? error : null}
          onAvatar={(next, problem) => {
            setAvatar(next);
            setError(problem || null);
          }} />
        <section className="min-w-0 rounded-2xl border border-border bg-card">
          <div className="space-y-6 p-5 sm:p-8">
            <h2 className="flex items-center gap-2.5 text-lg font-semibold tracking-tight">
              <UserRound className="size-5 text-highlight" />{t("browser.profileDetails")}
            </h2>
            <div className="space-y-2">
              <label htmlFor="display_name" className="block text-sm font-medium">{t("gen.display_name")}</label>
              <Input {...field("display_name")} autoComplete="nickname" maxLength={30} required
                className="h-11 rounded-lg" aria-describedby="display-name-hint" />
              <p id="display-name-hint" className={cn("text-[13px] text-muted-foreground", touched.display_name && errors.display_name && "text-destructive")}>
                {t("browser.nameLength")}
              </p>
            </div>
            <div className="space-y-2">
              <label htmlFor="username" className="block text-sm font-medium">{t("gen.username")}</label>
              <div className="relative">
                <AtSign className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
                <Input {...field("username")} autoComplete="username" autoCapitalize="none" spellCheck={false} maxLength={30}
                  className="h-11 rounded-lg pl-9" required aria-describedby="username-hint" />
              </div>
              <p id="username-hint" aria-live="polite" className={cn("text-[13px] text-muted-foreground", touched.username && errors.username && "text-destructive")}>
                {t(errors.username || "browser.usernameHelp")}
              </p>
            </div>
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-3">
                <label htmlFor="about" className="text-sm font-medium">{t("profile.about_me")}</label>
                <span id="about-count" className="text-xs text-muted-foreground tabular-nums">{draft.about.length} / 300</span>
              </div>
              <Textarea {...field("about")} rows={4} maxLength={300} aria-describedby="about-count" placeholder={t("browser.bioPlaceholder")} />
            </div>
            {(error === "browser.saveFailed" || error === "staff.stale") && <p role="alert" className="text-sm text-destructive">{t(error)}</p>}
          </div>
          <div className="flex flex-wrap items-center justify-end gap-2 border-t border-border p-5 sm:px-8">
            <Button variant="ghost" type="button" disabled={!dirty && !error} onClick={() => reset(profile)}>
              {t("profile.reset")}
            </Button>
            <Button type="submit" disabled={!dirty || saving}>
              {saving ? <Spinner aria-label={t("browser.loading")} /> : <Check />}{t("profile.save_changes")}
            </Button>
          </div>
        </section>
      </fieldset>
    </form>
  );
}
