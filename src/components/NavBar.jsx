import { useState } from "react";
import { Calculator, ChevronDown, LogIn, Menu, Search, Upload } from "lucide-react";
import { createPath, Link, useLocation, useMatch, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useAuthStore } from "../stores/authStore";
import { Button } from "./ui/button";
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from "./ui/dialog";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger,
} from "./ui/dropdown-menu";
import { Brand, DiscordLink } from "./Brand";
import { PostSearch } from "./posts/PostSearch";
import { LanguageSelector, ThemeSwitch } from "./Preferences";
import { UserAvatar } from "./UserAvatar";

function Account() {
  const { t } = useTranslation();
  const { user, profile, logout, banned } = useAuthStore();
  const navigate = useNavigate();
  const location = useLocation();
  if (banned) return <Button variant="outline" onClick={logout}>{t("gen.log_out")}</Button>;
  if (!user) return (
    <Button asChild className="max-[360px]:has-[>svg]:px-2 sm:has-[>svg]:px-4">
      <Link to="/login" state={{ returnTo: createPath(location) }}><LogIn className="max-[420px]:block hidden sm:block" /><span className="max-[420px]:sr-only">{t("gen.log_in")}</span></Link>
    </Button>
  );
  return (
    <>
      <Button asChild>
        <Link to="/createpost" aria-label={t("gen.upload")}><Upload /><span className="hidden sm:block">{t("gen.upload")}</span></Link>
      </Button>
      <DropdownMenu>
        <DropdownMenuTrigger className="cursor-pointer rounded-full" aria-label={t("gen.settings")}>
          <UserAvatar profile={profile} />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" sideOffset={10}>
          <DropdownMenuItem asChild><Link to="/dashboard">{t("gen.dashboard")}</Link></DropdownMenuItem>
          {(profile?.access?.posts || profile?.access?.forums) && (
            <DropdownMenuItem asChild><Link to="/staff">{t("staff.title")}</Link></DropdownMenuItem>
          )}
          <DropdownMenuItem asChild><Link to="/profilesettings">{t("gen.settings")}</Link></DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem onSelect={async () => { await logout(); navigate("/"); }}>{t("gen.log_out")}</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </>
  );
}

function GlobalSearch() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="ghost" size="icon" aria-label={t("gen.search")}><Search className="size-5" /></Button>
      </DialogTrigger>
      <DialogContent aria-describedby={undefined} className="px-3 sm:px-6">
        <DialogTitle>{t("gen.search")}</DialogTitle>
        <PostSearch onSearch={query => {
          setOpen(false);
          navigate("/posts?" + new URLSearchParams(query));
        }} />
      </DialogContent>
    </Dialog>
  );
}

function CalculatorLink() {
  const { t } = useTranslation();
  return (
    <DropdownMenuItem asChild>
      <Link to="/tools/calculators"><Calculator />{t("calc.title")}</Link>
    </DropdownMenuItem>
  );
}

export default function NavBar() {
  const { t } = useTranslation();
  const onPosts = useMatch("/posts");
  const farmForum = useMatch("/posts/:id/forum");
  const { pathname } = useLocation();
  const section = farmForum ? "/forums" : "/" + pathname.split("/")[1];
  const linkStyle = "flex h-full items-center border-b-2 border-transparent pt-0.5 hover:text-foreground aria-[current=page]:border-primary aria-[current=page]:text-highlight";
  const links = [
    ["/posts", t("gen.posts")], ["/forums", t("browser.forums")], ["/extra", t("gen.extra")],
  ];
  return (
    <header className="mc-ui fixed inset-x-0 top-0 z-40 border-b border-border bg-background text-foreground">
      <nav className="page-width flex h-16 items-center gap-1 sm:gap-3">
        <div className="-ml-2 lg:hidden">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" aria-label={t("browser.menu")}><Menu className="size-5" /></Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" sideOffset={12}>
              {links.map(([url, label]) => (
                <DropdownMenuItem key={url} asChild><Link to={url}>{label}</Link></DropdownMenuItem>
              ))}
              <DropdownMenuSeparator />
              <div className="px-2 pt-1 text-xs font-medium text-muted-foreground">{t("gen.tools")}</div>
              <CalculatorLink />
              <DropdownMenuSeparator />
              <DropdownMenuItem asChild><a href={import.meta.env.VITE_DISCORD_INVITE_URL}>{t("gen.discord_server")}</a></DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
        <Brand />
        <div className="ml-4 hidden h-full items-center gap-5 xl:ml-10 xl:gap-8 text-[15px] font-medium text-muted-foreground lg:flex">
          {links.map(([url, label]) => (
            <Link key={url} to={url} aria-current={section === url ? "page" : undefined}
              className={linkStyle}>
              {label}
            </Link>
          ))}
          <DropdownMenu>
            <DropdownMenuTrigger aria-current={section === "/tools" ? "page" : undefined}
              className={linkStyle + " cursor-pointer gap-1 data-[state=open]:text-foreground"}>
              {t("gen.tools")}<ChevronDown className="size-4" />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" sideOffset={6}>
              <CalculatorLink />
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
        <div className="ml-auto flex items-center gap-0.5 sm:gap-3">
          {!onPosts && <GlobalSearch />}
          <div className="hidden sm:block"><DiscordLink /></div>
          <ThemeSwitch />
          <LanguageSelector />
          <div className="mr-2 hidden h-5 w-px bg-border sm:block" />
          <Account />
        </div>
      </nav>
    </header>
  );
}
