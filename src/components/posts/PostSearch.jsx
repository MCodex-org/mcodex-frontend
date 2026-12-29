import { useState } from "react";
import { Search, X } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { ChoiceMenu } from "../ui/choice-menu";

export function PostSearch({ search = "", by = "posts", onSearch, placeholder, titleOnly = false }) {
  const { t } = useTranslation();
  const [term, setTerm] = useState(search);
  const [field, setField] = useState(by);
  return (
    <form
      role="search"
      onSubmit={event => {
        event.preventDefault();
        onSearch({ search: term.trim(), by: field });
      }}
      className="flex h-13 w-full max-w-xl items-center rounded-xl border border-input bg-card/95 text-foreground p-1.5 pl-3 shadow-lg transition focus-within:border-primary sm:pl-4"
    >
      <Search aria-hidden className="hidden size-5 shrink-0 text-muted-foreground sm:block" />
      <Input
        aria-label={placeholder || t("gen.search")}
        placeholder={placeholder || t("browser.search")}
        maxLength={titleOnly ? 160 : undefined}
        value={term}
        onChange={event => setTerm(event.target.value)}
        className="h-full flex-1 rounded-none border-0 bg-transparent px-1 shadow-none focus-visible:ring-0 sm:px-3 md:text-[15px] dark:bg-transparent"
      />
      {term && (
        <Button type="button" variant="ghost" size="icon-sm" aria-label={t("browser.clearSearch")}
          onClick={() => {
            setTerm("");
            if (search) onSearch({ search: "", by: field });
          }}>
          <X />
        </Button>
      )}
      {!titleOnly && <>
        <div className="mx-1 h-5 w-px bg-input" />
        <ChoiceMenu
          label={t("gen.search") + " · " + t(field === "posts" ? "gen.title" : "gen.output")}
          variant="ghost" value={field} onChange={setField}
          className="mr-1 max-w-[30%] gap-1.5 text-foreground/80 has-[>svg]:px-2 sm:mr-2"
          options={[{ value: "posts", label: t("gen.title") }, { value: "output", label: t("gen.output") }]}
        />
      </>}
      <Button type="submit" className="h-full px-5 sm:has-[>svg]:px-5" aria-label={t("gen.search")}>
        <span className="hidden sm:inline">{t("gen.search")}</span>
        <Search className="sm:hidden" />
      </Button>
    </form>
  );
}
