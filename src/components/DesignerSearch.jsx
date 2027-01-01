import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import axios from "axios";
import { Input } from "./ui/input";
import { UserAvatar, VerifiedBadge } from "./UserAvatar";

export function DesignerIdentity({ profile }) {
  return (
    <>
      <UserAvatar profile={profile} className="size-10" />
      <div className="min-w-0 text-sm">
        <div className="flex items-center gap-1.5 font-semibold">
          <span className="wrap-anywhere">{profile.display_name}</span>
          {profile.verified && <VerifiedBadge />}
        </div>
        <p className="wrap-anywhere text-muted-foreground">@{profile.username}</p>
      </div>
    </>
  );
}

export function DesignerSearch({ registered = false, select }) {
  const { t } = useTranslation();
  const [term, setTerm] = useState("");
  const search = term.trim().replace(/^@/, "");
  const status = registered ? "registered" : "";
  const { data, isError, isPending } = useQuery({
    queryKey: ["staff", "designers", "picker", status, search],
    enabled: !!search, gcTime: 0, retry: false,
    queryFn: async ({ signal }) => {
      const response = await axios.get(`${import.meta.env.VITE_SERVER_URL}/api/staff/designers`, {
        signal, params: { status, search },
      });
      return response.data.data;
    },
  });
  return (
    <div className="grid min-w-0 gap-2">
      <Input value={term} onChange={event => setTerm(event.target.value)} maxLength={160} autoComplete="off"
        placeholder={t("staff.findMember")} aria-label={t("staff.findMember")} />
      {search && (isError || isPending || !data.length ?
        <p role="status" className="text-sm text-muted-foreground">
          {t(isError ? "browser.failed" : isPending ? "browser.loading" : "staff.empty")}
        </p> :
        <div className="max-h-64 overflow-y-auto divide-y divide-border rounded-lg border border-border">
          {data.map(profile => (
            <button type="button" key={profile.id} onClick={() => select(profile)}
              className="flex w-full cursor-pointer items-center gap-3 p-3 text-left hover:bg-accent focus-visible:bg-accent">
              <DesignerIdentity profile={profile} />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
