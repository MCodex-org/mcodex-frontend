import { useTranslation } from "react-i18next";
import { Boxes, Check, ListFilter, MessageSquareText, MessagesSquare, Tags } from "lucide-react";
import { tagHue } from "@/lib/utils";
import { Button } from "../ui/button";
import { ChoiceMenu } from "../ui/choice-menu";

const row = "h-auto min-h-10 w-full justify-start gap-3 whitespace-normal px-3 py-2 text-left text-foreground/80 aria-pressed:bg-primary/10 aria-pressed:text-highlight";

export function ForumFilters({ filters, labels, update }) {
  const { t } = useTranslation();
  const kinds = [
    { value: "", label: t("forum.questions"), icon: <MessagesSquare /> },
    { value: "standalone", label: t("forum.standalone"), icon: <MessageSquareText /> },
    { value: "farms", label: t("forum.farms"), icon: <Boxes /> },
  ];
  const options = [{ value: "", label: t("forum.allLabels") },
    ...labels.map(label => ({ value: String(label.id), label: label.name }))];
  const current = options.find(item => item.value === filters.label);
  const selectLabel = label => update({ label: label === filters.label ? "" : label });

  return (
    <>
      <aside aria-label={t("browser.filters")} className="sticky top-20 hidden max-h-[calc(100dvh-6rem)] flex-col self-start lg:flex">
        {!filters.post_id && (
          <div className="mb-5 grid gap-1 border-b border-border pb-5">
            {kinds.map(({ value, label, icon }) => (
              <Button key={value} variant="ghost" className={row} aria-pressed={(filters.kind || "") === value}
                onClick={() => update({ kind: value })}>
                {icon}{label}
              </Button>
            ))}
          </div>
        )}
        <div className="mb-2 flex min-h-8 items-center justify-between px-3">
          <h2 className="text-sm font-semibold">{t("forum.labels")}</h2>
        </div>
        <div className="min-h-0 space-y-0.5 overflow-y-auto overscroll-contain">
          {labels.map(label => (
            <Button key={label.id} variant="ghost" title={label.description}
              className={row + " font-normal"} aria-pressed={filters.label === String(label.id)}
              onClick={() => selectLabel(String(label.id))}>
              <span className="size-2 shrink-0 rounded-full bg-current" style={{ color: labelColor(label.id) }} />
              <span className="wrap-anywhere">{label.name}</span>
              {filters.label === String(label.id) && <Check className="ml-auto" />}
            </Button>
          ))}
        </div>
      </aside>
      <div className="mb-3 flex min-w-0 gap-2 lg:hidden">
        {!filters.post_id && (
          <ChoiceMenu label={t("forum.kind")} icon={<ListFilter />} align="start"
            className="h-10 min-w-0 flex-1 justify-between gap-1 max-sm:has-[>svg]:px-2 max-[400px]:text-xs max-[420px]:[&>svg:first-child]:hidden"
            options={kinds} value={filters.kind ?? ""} onChange={kind => update({ kind })} />
        )}
        <ChoiceMenu label={t("forum.labels")} icon={<Tags />}
          className="h-10 min-w-0 flex-1 justify-between gap-1 max-sm:has-[>svg]:px-2 max-[400px]:text-xs max-[420px]:[&>svg:first-child]:hidden"
          options={options} value={current?.value ?? ""} onChange={selectLabel} />
      </div>
    </>
  );
}

export function StatusFilter({ filters, data, update }) {
  const { t } = useTranslation();
  const counts = {
    all: data && data.open_count + data.closed_count,
    open: data?.open_count,
    closed: data?.closed_count,
  };
  return (
    <div role="group" aria-label={t("gen.status")} className="flex min-w-0 items-center gap-1 rounded-xl border border-border bg-card p-1 max-sm:w-full">
      {Object.entries(counts).map(([status, count]) => (
        <Button key={status} variant="ghost" size="sm" aria-pressed={(filters.status || "all") === status}
          className="min-w-0 gap-1.5 rounded-lg px-3 text-muted-foreground aria-pressed:bg-accent aria-pressed:text-foreground max-sm:flex-auto max-sm:px-1 max-[380px]:text-xs"
          onClick={() => update({ status: status === "all" ? "" : status })}>
          {status === "all" ? t("browser.any") : t("forum." + status)}
          {count != null && <span className="text-xs tabular-nums opacity-70">{count}</span>}
        </Button>
      ))}
    </div>
  );
}

function labelColor(id) {
  return `oklch(var(--tag-lightness) 0.135 ${tagHue(id)})`;
}
