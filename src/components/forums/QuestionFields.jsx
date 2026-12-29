import { SlidersHorizontal, Tags } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Panel } from "../compose/Fields";
import ForumLabelSelector from "../ForumLabelSelector";

export function QuestionFields({ title, message, settings, media, labels, selected, onSelect, busy }) {
  const { t } = useTranslation();
  return (
    <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(340px,33%)] lg:gap-6">
      <div className="min-w-0 space-y-6 rounded-2xl border border-border bg-card p-4 sm:p-6">
        {title}
        {message}
        <div className="border-t border-border pt-5">{media}</div>
      </div>
      <div className="grid min-w-0 gap-5 sm:grid-cols-2 lg:grid-cols-1 lg:gap-6">
        <Panel title={t("forum.game")} icon={<SlidersHorizontal />}>
          {settings}
        </Panel>
        {!!labels.length && (
          <Panel title={t("forum.labels")} icon={<Tags />}
            action={<span className="text-sm text-muted-foreground tabular-nums">{selected.length} / 5</span>}>
            <ForumLabelSelector labels={labels} selected={selected} onChange={onSelect} disabled={busy} />
          </Panel>
        )}
      </div>
    </div>
  );
}
