import { useState } from "react";
import { ChevronDown, Globe, Monitor, Moon, Sun } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "./ui/button";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuTrigger,
} from "./ui/dropdown-menu";
import { getTheme, setTheme } from "@/lib/theme";

const languages = { en: "English", zh: "简体中文", tr: "Türkçe", lt: "Lietuvių" };

export function LanguageSelector() {
  const { t, i18n } = useTranslation();
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" aria-label={t("browser.language")} className="gap-1.5 text-foreground/80 has-[>svg]:px-2">
          <Globe className="size-[18px]" />
          <span className="hidden uppercase sm:block">{i18n.resolvedLanguage}</span>
          <ChevronDown className="hidden size-3.5 sm:block" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" sideOffset={10}>
        <DropdownMenuRadioGroup value={i18n.resolvedLanguage} onValueChange={lang => i18n.changeLanguage(lang)}>
          {Object.entries(languages).map(([code, name]) => (
            <DropdownMenuRadioItem key={code} value={code}>{name}</DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export function ThemeSwitch() {
  const { t } = useTranslation();
  const [preference, setPreference] = useState(getTheme);
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" aria-label={t("browser.theme")} title={t("browser.theme")}>
          <Sun className="size-[18px] dark:hidden" />
          <Moon className="hidden size-[18px] dark:block" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" sideOffset={10}>
        <DropdownMenuRadioGroup value={preference} onValueChange={mode => {
          setPreference(mode);
          setTheme(mode);
        }}>
          {Object.entries({ system: <Monitor />, light: <Sun />, dark: <Moon /> }).map(([key, icon]) => (
            <DropdownMenuRadioItem key={key} value={key}>
              {icon} {t("browser." + key)}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
