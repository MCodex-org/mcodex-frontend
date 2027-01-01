import { useState } from "react";
import { Link, Navigate, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useQuery } from "@tanstack/react-query";
import axios from "axios";
import {
  BadgeCheck, BadgeMinus, Ban, Boxes, Lock, LockOpen, MessageSquare, Pin, SearchX, ShieldCheck,
  UserCheck, Users, UserPlus, Pencil, Link2,
} from "lucide-react";
import toast from "react-hot-toast";
import { useAuthStore } from "@/stores/authStore";
import { useForumActions } from "@/hooks/useForums";
import { Pagination } from "@/components/posts/PostGrid";
import { PostImage } from "@/components/posts/PostImage";
import { readPage } from "@/components/posts/filters";
import { Status } from "@/components/Dashboard";
import { UserAvatar, VerifiedBadge } from "@/components/UserAvatar";
import { Button } from "@/components/ui/button";
import { Loading } from "@/components/ui/loading";
import { ReviewActions } from "@/components/ReviewActions";
import DesignerDialog from "@/components/DesignerDialog";
import { DesignerIdentity } from "@/components/DesignerSearch";
import StaffDialog from "@/components/StaffDialog";
import { DashboardSearch } from "./DashboardPage";

const sections = [
  { key: "posts", permission: "posts", label: "gen.posts", icon: <Boxes className="size-4" />,
    filters: { pending: "browser.pending", "": "staff.allPosts", approved: "gen.approved", rejected: "browser.rejected" } },
  { key: "designers", permission: "posts", label: "post.designers", icon: <UserCheck className="size-4" />,
    filters: { "": "staff.allDesigners", staff_created: "staff.unclaimed", registered: "staff.registered" } },
  { key: "forums", permission: "forums", label: "browser.forums", icon: <MessageSquare className="size-4" />,
    filters: { "": "forum.questions", open: "forum.open", closed: "forum.closed", pinned: "forum.pinned", locked: "forum.locked" } },
  { key: "members", permission: "admin", label: "staff.members", icon: <Users className="size-4" />,
    filters: { "": "staff.allMembers", staff: "staff.staff", verified: "browser.verified", banned: "staff.banned" } },
];

const row = "flex flex-wrap items-center gap-3 px-4 py-4 hover:bg-muted/25 sm:gap-5 sm:px-5";
const meta = "mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground sm:text-[13px]";
const actions = "flex w-full flex-wrap items-center gap-2 sm:w-auto sm:justify-end";
const badge = "inline-flex items-center gap-1 rounded-md bg-muted px-2 py-1 text-xs font-medium";

function PostRow({ item, onDeleted }) {
  const { t, i18n } = useTranslation();
  const { search } = useLocation();
  const state = { staffSearch: search };
  return (
    <li className={row}>
      <Link to={`/posts/${item.id}`} state={state} className="flex min-w-0 flex-1 items-center gap-3 hover:text-highlight sm:gap-4">
        <div className="relative grid aspect-video w-20 shrink-0 place-items-center overflow-hidden rounded-lg bg-muted lg:w-28">
          <PostImage key={item.thumbnail} file={item.thumbnail} />
        </div>
        <div className="min-w-0">
          <h2 className="font-semibold wrap-anywhere">{item.title || item.id}</h2>
          <p className={meta}>
            <span className="wrap-anywhere">@{item.username}</span>
            <time dateTime={item.created_at}>{new Date(item.created_at).toLocaleDateString(i18n.resolvedLanguage, { dateStyle: "medium" })}</time>
            {item.posted_by_staff && <span>{t("staff.posted")}</span>}
            {item.unlisted && <span>{t("browser.unlisted")}</span>}
            <span className="uppercase">{item.available_translations.join(" · ")}</span>
            <span className="md:hidden"><Status value={item.approval_status} /></span>
          </p>
          {item.reject_reason && <p className="mt-1 line-clamp-2 text-sm wrap-anywhere text-destructive">{item.reject_reason}</p>}
        </div>
      </Link>
      <div className="max-md:hidden"><Status value={item.approval_status} /></div>
      <div className={actions + " max-md:w-full lg:min-w-80"}>
        <ReviewActions item={item} state={state} onDeleted={onDeleted} />
      </div>
    </li>
  );
}

function ForumRow({ item }) {
  const { t } = useTranslation();
  const { search } = useLocation();
  const { update, busy } = useForumActions(item.id);
  const link = { to: `/forums/${item.id}`, state: { staffSearch: search, fromFarm: false } };
  async function toggle(action, value) {
    try {
      await update({ action, value });
      toast.success(t("thread.updated"));
    } catch (error) { toast.error(error.message); }
  }
  return (
    <li className={row}>
      <Link {...link} className="min-w-0 flex-1 hover:text-highlight">
        <h2 className="font-semibold wrap-anywhere">{item.title}</h2>
        <div className={meta}>
          <span className="wrap-anywhere">@{item.username}</span>
          <span>{t(item.post_id ? "browser.farmForum" : "forum.standalone")}</span>
          <span>{item.replies} {t("forum.replies")}</span>
          <span className={badge}>{t("forum." + item.status)}</span>
          {item.pinned && <span className={badge}><Pin className="size-3" />{t("forum.pinned")}</span>}
          {item.locked && <span className={badge}><Lock className="size-3" />{t("forum.locked")}</span>}
        </div>
      </Link>
      <div className={actions}>
        <Button variant="outline" size="icon-sm" disabled={busy} title={t(item.pinned ? "thread.unpin" : "thread.pin")}
          aria-label={t(item.pinned ? "thread.unpin" : "thread.pin")} aria-pressed={item.pinned} onClick={() => toggle("pin", !item.pinned)}>
          <Pin className={item.pinned ? "fill-primary" : ""} />
        </Button>
        <Button variant="outline" size="icon-sm" disabled={busy} title={t(item.locked ? "thread.unlock" : "thread.lock")}
          aria-label={t(item.locked ? "thread.unlock" : "thread.lock")} onClick={() => toggle("lock", !item.locked)}>
          {item.locked ? <LockOpen /> : <Lock />}
        </Button>
        <Button variant="secondary" size="sm" asChild><Link {...link}>{t("thread.manage")}</Link></Button>
      </div>
    </li>
  );
}

function MemberRow({ item, open }) {
  const { t } = useTranslation();
  const user = useAuthStore(state => state.user);
  return (
    <li className={row}>
      <Link to={`/u/${item.username}`} className="flex min-w-40 flex-1 items-center gap-3 hover:text-highlight">
        <UserAvatar profile={item} size="lg" />
        <div className="min-w-0 wrap-anywhere">
          <h2 className="flex items-center gap-1.5 font-semibold">
            <span>{item.display_name}</span>{item.verified && <VerifiedBadge />}
          </h2>
          <p className="text-sm text-muted-foreground">@{item.username}</p>
        </div>
      </Link>
      <div className="flex flex-wrap gap-1.5 empty:hidden max-sm:w-full">
        {item.banned && <span className={badge + " text-destructive"}>{t("staff.banned")}</span>}
        {item.roles.map(role => <span key={role} className={badge}>{t("staff." + role)}</span>)}
      </div>
      {item.id !== user && <div className={actions + " max-sm:[&_svg]:hidden"}>
        <Button variant="outline" size="sm" onClick={() => open("roles")}><ShieldCheck />{t("staff.roles")}</Button>
        <Button variant="outline" size="sm" onClick={() => open(item.verified ? "unverify" : "verify")}>
          {item.verified ? <BadgeMinus /> : <BadgeCheck />}{t(item.verified ? "staff.unverify" : "staff.verify")}
        </Button>
        <Button variant="ghost" size="sm" className={item.banned ? "text-highlight" : "text-destructive hover:text-destructive"}
          onClick={() => open(item.banned ? "unban" : "ban")}>
          {item.banned ? <UserCheck /> : <Ban />}{t(item.banned ? "staff.unban" : "staff.ban")}
        </Button>
      </div>}
    </li>
  );
}

function DesignerRow({ item, open }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { search } = useLocation();
  return (
    <li className={row}>
      <Link to={`/u/${item.username}`} className="flex min-w-40 flex-1 items-center gap-3 hover:text-highlight">
        <DesignerIdentity profile={item} />
      </Link>
      <div className={actions}>
        {item.can_edit && <Button variant="outline" size="sm" onClick={() => open("edit")}>
          {t("staff.editDesigner")}
        </Button>}
        {item.staff_created && <Button variant="outline" size="sm" onClick={() => open("link")}>
          <Link2 />{t("staff.link")}
        </Button>}
        <Button variant="secondary" size="sm"
          onClick={() => navigate("/createpost", { state: { postAs: item, staffSearch: search } })}>
          <Pencil />{t("staff.postAs")}
        </Button>
      </div>
    </li>
  );
}

const rows = { posts: PostRow, designers: DesignerRow, members: MemberRow, forums: ForumRow };

export default function StaffPage() {
  const { profile, user } = useAuthStore();
  const [params] = useSearchParams();
  const available = sections.filter(section => profile.access?.[section.permission]);
  const section = available.find(item => item.key === params.get("tab")) ?? available[0];
  if (!section) return <Navigate replace to="/dashboard" />;
  return <Panel key={user + section.key} section={section} available={available} user={user} />;
}

function Panel({ section, available, user }) {
  const { t, i18n } = useTranslation();
  const [params, setParams] = useSearchParams();
  const [dialog, setDialog] = useState(null);
  const { key, filters } = section;
  const Row = rows[key];
  const status = Object.hasOwn(filters, params.get("status")) ? params.get("status") : Object.keys(filters)[0];
  const page = readPage(params);
  const search = params.get("search")?.trim() || "";
  const options = { status, search, page, lang: i18n.resolvedLanguage };
  const { data, isPending, isError, refetch } = useQuery({
    queryKey: ["staff", key, user, options], retry: false, staleTime: 0, gcTime: 0,
    queryFn: async ({ signal }) => {
      try {
        const response = await axios.get(`${import.meta.env.VITE_SERVER_URL}/api/staff/${key}`, { signal, params: options });
        return response.data.data;
      } catch (error) {
        if (error.response?.data?.code === "FORBIDDEN") useAuthStore.getState().fetchProfile();
        throw error;
      }
    },
  });
  function update(patch) {
    const next = { tab: key, status, search, page: 1, ...patch };
    if (!next.search) delete next.search;
    if (next.page === 1) delete next.page;
    setParams(next);
  }
  return (
    <div className="mc-ui min-h-[calc(100dvh-4rem)] pb-16">
      <title>{t("staff.title") + " · MCodex"}</title>
      <div className="posts-hero border-b border-border">
        <div className="page-width max-w-6xl pt-8 sm:pt-11">
          <h1 className="flex items-center gap-3 text-3xl font-bold tracking-tight sm:text-4xl">
            <ShieldCheck className="size-8 text-highlight" />{t("staff.title")}
          </h1>
          <nav className="mt-5 flex flex-wrap gap-x-5 text-sm font-medium text-muted-foreground sm:gap-8">
            {available.map(({ key: tab, icon, label }) => (
              <Link key={tab} to={"/staff?tab=" + tab} aria-current={key === tab ? "page" : undefined}
                className="flex items-center gap-2 border-b-2 border-transparent py-3 hover:text-foreground aria-[current=page]:border-primary aria-[current=page]:text-highlight">
                {icon}{t(label)}
              </Link>
            ))}
          </nav>
        </div>
      </div>
      <section className="page-width max-w-6xl">
        <div className="flex flex-col justify-between gap-3 py-5 md:flex-row md:items-center">
          <div className="flex flex-wrap items-center gap-1">
            {Object.entries(filters).map(([value, label]) => (
              <Button key={value} variant={value === status ? "secondary" : "ghost"} size="sm"
                aria-pressed={value === status} className="text-muted-foreground aria-pressed:text-foreground max-sm:gap-1 max-sm:px-2 max-sm:text-xs"
                onClick={() => update({ status: value })}>
                {t(label)}
                {value === status && data && !isError && <span className="text-xs tabular-nums text-highlight">{data[0]?.count ?? 0}</span>}
              </Button>
            ))}
          </div>
          {key === "designers" && <Button size="sm" onClick={() => setDialog({ action: "create" })}>
            <UserPlus />{t("create_profile.create_profile")}
          </Button>}
          <DashboardSearch key={search} search={search} onChange={update} placeholder={t(key === "members" || key === "designers" ? "staff.findMember" : "staff.findContent")} />
        </div>
        {isPending ? <Loading className="min-h-72" /> : isError || !data.length ? (
          <div className="grid min-h-72 place-content-center justify-items-center gap-3 rounded-2xl border border-border bg-card text-center">
            <SearchX className="size-8 text-muted-foreground" />
            <p role="status">{t(isError ? "browser.failed" : key === "posts" && status === "pending" && !search && page === 1 ? "staff.caughtUp" : "staff.empty")}</p>
            {isError ? <Button onClick={() => refetch()}>{t("browser.retry")}</Button> :
              <Button variant="outline" onClick={() => update({ status: "", search: "" })}>{t("filter.clear_all")}</Button>}
          </div>
        ) : (
          <>
            <ul className="divide-y divide-border overflow-hidden rounded-2xl border border-border bg-card">
              {data.map(item => <Row key={item.id} item={item} open={action => setDialog({ item, action })}
                onDeleted={() => { if (data.length === 1 && page > 1) update({ page: page - 1 }); }} />)}
            </ul>
            <Pagination page={page} count={Number(data[0].count)} onChange={page => update({ page })} />
          </>
        )}
      </section>
      {dialog && (key === "designers" ?
        <DesignerDialog {...dialog} close={() => setDialog(null)}
          onSaved={profile => {
            if (dialog.action !== "edit" || profile.username !== dialog.item.username ||
                (search && profile.display_name !== dialog.item.display_name)) {
              update({ search: profile.username, status: "" });
            }
          }} /> :
        <StaffDialog {...dialog} section={key} close={() => setDialog(null)} />)}
    </div>
  );
}
