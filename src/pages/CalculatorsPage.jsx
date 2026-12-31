import { createElement, useState } from "react";
import { useTranslation } from "react-i18next";
import { useSearchParams } from "react-router-dom";
import {
  ArrowUpRight, Boxes, CircuitBoard, Gem, Grid3X3, Orbit, RectangleVertical,
  RotateCcw, Scan, ScrollText, Coins,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { ChoiceMenu } from "@/components/ui/choice-menu";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import "./calculators.css";
import {
  barterLoot, comparatorRange, farmStorage, integer, isSlimeChunk, portalTarget, worldSeed,
} from "@/lib/calculators";

const mapSize = 11;
const mapRadius = Math.floor(mapSize / 2);
const center = Math.floor(mapSize ** 2 / 2);
const coordinate = { min: -29999999, max: 29999999 };
const limits = {
  x: coordinate, z: coordinate,
  ingots: { min: 1, max: 1_000_000_000 },
  rate: { min: 1, max: 1_000_000_000 },
  minutes: { min: 1, max: 525600 },
};

function parseField(name, value) {
  const range = limits[name];
  return range ? integer(value, range.min, range.max) : worldSeed(value);
}

const calculators = [
  { id: "slime", icon: Grid3X3, component: Slime, defaults: { seed: "0", x: "0", z: "0", selected: center } },
  { id: "portal", icon: RectangleVertical, component: Portal, defaults: { from: "overworld", x: "1200", z: "-750" } },
  { id: "storage", icon: Boxes, component: Storage, defaults: { rate: "36000", minutes: "60", stack: "64" } },
  { id: "comparator", icon: CircuitBoard, component: Comparator, defaults: { slots: "5", stack: "64", strength: "3" } },
  { id: "barter", icon: Coins, component: Barter, defaults: { ingots: "640" } },
];

function Field({ name, label, value, onChange }) {
  const { t } = useTranslation();
  const { min, max } = limits[name] ?? {};
  const invalid = parseField(name, value) === null;
  return (
    <label className="grid min-w-0 gap-2 text-sm font-medium">
      {label}
      <Input className="h-11 rounded-lg bg-background font-mono tabular-nums md:text-base"
        value={value} inputMode={min >= 0 ? "numeric" : "text"} autoComplete="off"
        onChange={event => onChange(event.target.value.trim())} aria-invalid={invalid} />
      {invalid && <span className="text-xs font-normal text-destructive">
        {name === "seed" ? t("calc.invalidSeed") : t("calc.range", { min, max })}
      </span>}
    </label>
  );
}

function Choice({ label, value, onChange, options }) {
  return (
    <div className="grid min-w-0 gap-2 text-sm font-medium">
      {label}
      <ChoiceMenu {...{ label, value, onChange, options }} align="start" className="h-11 w-full min-w-0 justify-between bg-background" />
    </div>
  );
}

function StackSize(props) {
  const { t } = useTranslation();
  return <Choice label={t("calc.stack")} options={["64", "16", "1"].map(value => ({ value, label: value }))} {...props} />;
}

function Coordinates({ field }) {
  return (
    <div className="calculator-coordinates grid grid-cols-2 items-start gap-3">
      {["x", "z"].map(axis => (
        <Field key={axis} name={axis} label={axis.toUpperCase()} {...field(axis)} />
      ))}
    </div>
  );
}

function Results({ children }) {
  const { t } = useTranslation();
  return (
    <div className="flex min-w-0 flex-col justify-center border-border bg-background/60 p-5 max-md:border-t sm:p-7 md:border-l lg:p-9">
      {children || <p className="text-center text-sm text-muted-foreground" role="status">{t("calc.invalid")}</p>}
    </div>
  );
}

function Stats({ rows }) {
  const { t, i18n } = useTranslation();
  return (
    <dl aria-live="polite" className="divide-y divide-border">
      {rows.map(([key, value], i) => (
        <div key={key} className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 py-3 first:pt-0 last:pb-0">
          <dt className="text-sm text-muted-foreground">{t("calc." + key)}</dt>
          <dd className={cn("font-semibold tabular-nums", i === 0 && "text-2xl text-highlight")}>
            {value.toLocaleString(i18n.resolvedLanguage)}
          </dd>
        </div>
      ))}
    </dl>
  );
}

function SlimeMap({ seed, x, z, selected, onSelect }) {
  const { t } = useTranslation();
  const cells = Array.from({ length: mapSize ** 2 }, (_, index) => {
    const cx = Math.floor(x / 16) + index % mapSize - mapRadius;
    const cz = Math.floor(z / 16) + Math.floor(index / mapSize) - mapRadius;
    return { cx, cz, slime: isSlimeChunk(seed, cx, cz) };
  });
  const { cx, cz, slime } = cells[selected];
  const bounds = chunk => chunk * 16 + " … " + (chunk * 16 + 15);
  function move(event) {
    const offset = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -mapSize, ArrowDown: mapSize }[event.key];
    if (!offset) return;
    event.preventDefault();
    if ((offset === -1 && selected % mapSize === 0) || (offset === 1 && selected % mapSize === mapSize - 1)) return;
    const next = selected + offset;
    if (cells[next]) {
      onSelect(next);
      event.currentTarget.children[next].focus();
    }
  }
  return (
    <div className="slime-map" style={{ "--chunks": mapSize }}>
      <div className="slime-chart">
        <div className="mb-1 flex justify-between font-mono text-xs text-muted-foreground"><span>↑ −Z</span><span>+X →</span></div>
        <div className="slime-grid" role="group" aria-label={t("calc.slime")} onKeyDown={move}>
          {cells.map(({ cx, cz, slime }, i) => (
            <button key={i} type="button" tabIndex={i === selected ? 0 : -1} aria-pressed={i === selected}
              aria-label={cx + ", " + cz + " · " + t(slime ? "calc.slimeChunk" : "calc.normalChunk")}
              title={'X ' + bounds(cx) + ' / Z ' + bounds(cz)} onClick={() => onSelect(i)}
              className={slime ? "slime-chunk" : undefined}>
              {i === center && <span className="slime-position" />}
            </button>
          ))}
        </div>
      </div>
      <div className="grid min-w-0 gap-2 text-sm sm:gap-3">
        <div className="flex flex-wrap gap-x-4 gap-y-2 text-xs text-muted-foreground">
          <span className="flex items-center gap-2"><span className="slime-chunk size-3 rounded-xs" />{t("calc.slimeChunk")}</span>
          <span className="flex items-center gap-2"><span className="slime-position" />{t("calc.origin")}</span>
        </div>
        <div aria-live="polite" className="border-t border-border pt-2 sm:pt-3">
          <div className="flex flex-wrap gap-x-3 gap-y-1 sm:flex-col">
            <p className="font-semibold">{t(slime ? "calc.slimeChunk" : "calc.normalChunk")}</p>
            <p className="text-muted-foreground">{t("calc.chunk")} ({cx}, {cz})</p>
          </div>
          <div className="mt-1 flex flex-wrap gap-x-4 font-mono text-xs leading-5 sm:mt-3 sm:flex-col">
            <span>X {bounds(cx)}</span><span>Z {bounds(cz)}</span>
          </div>
        </div>
      </div>
    </div>
  );
}

function Slime({ values, field, header }) {
  const { t } = useTranslation();
  const seed = worldSeed(values.seed);
  const x = parseField("x", values.x);
  const z = parseField("z", values.z);
  return (
    <>
      <div className="grid min-w-0 content-center gap-3">
        {header}
        <Field name="seed" label={t("calc.seed")} {...field("seed")} />
        <Coordinates field={field} />
      </div>
      <Results>
        {seed !== null && x !== null && z !== null &&
          <SlimeMap {...{ seed, x, z }} selected={values.selected} onSelect={field("selected").onChange} />}
      </Results>
    </>
  );
}

function Portal({ values, field, header }) {
  const { t } = useTranslation();
  const x = parseField("x", values.x);
  const z = parseField("z", values.z);
  const fromNether = values.from === "nether";
  const target = x !== null && z !== null && portalTarget(x, z, fromNether);
  const dimensions = ["overworld", "nether"].map(value => ({ value, label: t("calc." + value) }));
  return (
    <>
      <div className="grid min-w-0 content-start gap-5 p-5 sm:p-7 lg:p-9">
        {header}
        <Choice label={t("calc.from")} {...field("from")} options={dimensions} />
        <Coordinates field={field} />
      </div>
      <Results>
        {target && (Math.max(Math.abs(target.blockX), Math.abs(target.blockZ)) >= 30000000
          ? <p role="status">{t("calc.outside")}</p>
          : <Stats rows={[
            [fromNether ? "overworld" : "nether", "X " + target.blockX + "   Z " + target.blockZ],
            ["chunk", target.chunkX + ", " + target.chunkZ],
          ]} />)}
      </Results>
    </>
  );
}

function Storage({ values, field, header }) {
  const { t } = useTranslation();
  const rate = parseField("rate", values.rate);
  const minutes = parseField("minutes", values.minutes);
  const totals = rate && minutes && farmStorage(rate, minutes, Number(values.stack));
  return (
    <>
      <div className="grid min-w-0 content-start gap-5 p-5 sm:p-7 lg:p-9">
        {header}
        <Field name="rate" label={t("calc.rate")} {...field("rate")} />
        <Field name="minutes" label={t("calc.minutes")} {...field("minutes")} />
        <StackSize {...field("stack")} />
      </div>
      <Results>{totals && <Stats rows={Object.entries(totals)} />}</Results>
    </>
  );
}

function Comparator({ values, field, header }) {
  const { t } = useTranslation();
  const slots = ["5", "9", "27", "54"].map(value => ({ value, label: t("calc.slots" + value) }));
  const level = Number(values.strength);
  const range = comparatorRange(Number(values.slots), Number(values.stack), level);
  return (
    <>
      <div className="grid min-w-0 content-start gap-5 p-5 sm:p-7 lg:p-9">
        {header}
        <Choice label={t("calc.container")} {...field("slots")} options={slots} />
        <StackSize {...field("stack")} />
        <label className="grid min-w-0 gap-2 text-sm font-medium">
          <span className="flex justify-between">{t("calc.signal")}<span>{level}</span></span>
          <input type="range" className="h-6 w-full cursor-pointer accent-primary" min="0" max="15"
            value={level} onChange={event => field("strength").onChange(event.target.value)} />
        </label>
      </div>
      <Results>
        <div className="mb-7 flex gap-1" aria-hidden>
          {Array.from({ length: 15 }, (_, i) => <span key={i} className={cn("h-5 flex-1 rounded-xs", i < level ? "bg-primary" : "bg-muted")} />)}
        </div>
        {range ? <Stats rows={Object.entries(range)} /> : <p role="status">{t("calc.skipped")}</p>}
      </Results>
    </>
  );
}

function Barter({ values, field, header }) {
  const { t, i18n } = useTranslation();
  const ingots = parseField("ingots", values.ingots);
  const percent = new Intl.NumberFormat(i18n.resolvedLanguage, { style: "percent", maximumFractionDigits: 2 });
  return (
    <>
      <div className="grid min-w-0 content-start gap-5 p-5 sm:p-7 lg:p-9">
        {header}
        <Field name="ingots" label={t("calc.ingots")} {...field("ingots")} />
      </div>
      <Results>
        {ingots && <table className="w-full text-right text-sm wrap-anywhere tabular-nums">
          <thead className="text-xs text-muted-foreground"><tr>
            <th className="pb-2 text-left">{t("calc.item")}</th>
            <th className="px-2 pb-2">{t("calc.chance")}</th>
            <th className="pb-2">{t("calc.expected")}</th>
          </tr></thead>
          <tbody>
            {barterLoot(ingots).map(({ item, chance, expected }) => (
              <tr key={item} className="border-t border-border">
                <td className="py-2 text-left">{t("calc." + item)}</td>
                <td className="px-2 text-muted-foreground">{percent.format(chance)}</td>
                <td className="font-medium">{expected.toLocaleString(i18n.resolvedLanguage, { maximumFractionDigits: 2 })}</td>
              </tr>
            ))}
          </tbody>
        </table>}
      </Results>
    </>
  );
}

const resources = [
  { name: "Pearl Calculator", description: "cannon", icon: Orbit, type: "web", license: "MIT",
    url: "https://whats2000.github.io/PearlCalculatorBlazor/" },
  { name: "nether9", description: "wither", icon: Scan, type: "web", license: "MIT-0",
    url: "https://spadix0.github.io/nether9/" },
  { name: "Geode Finder", description: "geodes", icon: Gem, type: "desktop", license: "MIT",
    url: "https://github.com/soulsoiledit/geode-finder/releases" },
  { name: "S2RM", description: "materials", icon: ScrollText, type: "desktop", license: "MIT",
    url: "https://github.com/ncolyer11/S2RM/releases" },
];

function ExternalTools() {
  const { t } = useTranslation();
  return (
    <section className="calculator-community">
      <h2 className="mb-4 text-xl font-semibold tracking-tight">{t("calc.external")}</h2>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {resources.map(({ name, description, icon, type, license, url }) => (
          <a key={url} href={url} target="_blank" rel="noreferrer"
            className="group flex flex-col gap-2 rounded-xl border border-border bg-card p-5 hover:border-primary/60">
            <div className="flex items-center gap-2.5 font-semibold">
              {createElement(icon, { className: "size-5 text-highlight" })}{name}
              <ArrowUpRight className="ml-auto size-4 text-muted-foreground group-hover:text-highlight" />
            </div>
            <p className="mb-2 text-sm text-muted-foreground">{t("calc." + description)}</p>
            <div className="mt-auto text-xs font-medium text-muted-foreground">{t("calc." + type)} · {license}</div>
          </a>
        ))}
      </div>
    </section>
  );
}

export default function CalculatorsPage() {
  const { t } = useTranslation();
  const [params, setParams] = useSearchParams();
  const [inputs, setInputs] = useState({});
  const { id, defaults, component: Calculator, icon: ActiveIcon } =
    calculators.find(item => item.id === params.get("tool")) ?? calculators[0];
  const values = inputs[id] ?? defaults;
  function field(name) {
    return {
      value: values[name],
      onChange: value => setInputs(prev => {
        const next = { ...(prev[id] ?? defaults), [name]: value };
        if (id === "slime" && name !== "selected") next.selected = center;
        return { ...prev, [id]: next };
      }),
    };
  }
  const select = tool => setParams({ tool }, { preventScrollReset: true });
  const header = (
    <div className="calculator-header">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-2xl font-semibold tracking-tight">{t("calc." + id)}</h2>
        <Button variant="ghost" size="icon" aria-label={t("calc.reset")} title={t("calc.reset")}
          onClick={() => setInputs({ ...inputs, [id]: defaults })}><RotateCcw /></Button>
      </div>
      <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{t("calc." + id + "Hint")}</p>
    </div>
  );
  return (
    <div className="mc-ui pb-16">
      <title>{t("calc.title") + " · MCodex"}</title>
      <div className="posts-hero forum-hero">
        <header className="page-width py-7 sm:py-10">
          <h1 className="text-4xl font-bold tracking-[-0.045em] sm:text-5xl">
            {t("calc.title")}<span aria-hidden className="ml-1 inline-block size-[0.17em] bg-primary" />
          </h1>
          <p className="mt-3 max-w-2xl text-sm text-foreground/80 sm:text-base">{t("calc.intro")}</p>
        </header>
      </div>
      <div className="page-width">
        <div className="mb-5 hidden flex-wrap gap-2 lg:flex" role="group" aria-label={t("calc.title")}>
          {calculators.map(({ id: key, icon }) => (
            <Button key={key} variant="outline" aria-pressed={id === key} onClick={() => select(key)}
              className="h-10 border-border aria-pressed:border-primary/50 aria-pressed:bg-primary/10 aria-pressed:text-highlight">
              {createElement(icon)}{t("calc." + key)}
            </Button>
          ))}
        </div>
        <ChoiceMenu label={t("calc.title")} value={id} onChange={select} align="start" icon={<ActiveIcon />}
          options={calculators.map(({ id }) => ({ value: id, label: t("calc." + id) }))}
          className="mb-4 h-11 w-full justify-start lg:hidden [&>svg:last-child]:ml-auto" />
        <section className={cn("grid grid-cols-1 overflow-hidden rounded-2xl border border-border bg-card md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]",
          id === "slime" && "slime-calculator")}>
          <Calculator {...{ values, field, header }} />
        </section>
        <ExternalTools />
      </div>
    </div>
  );
}
