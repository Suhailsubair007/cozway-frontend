/* eslint-disable react/prop-types */
import { Checkbox } from "@/components/ui/checkbox";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { cn } from "@/lib/utils";
import { FILTER_PARAMS, OPTION_GROUPS } from "./filters";

// Open when the panel first shows, along with any group that has a selection.
const OPEN_BY_DEFAULT = ["categories", "fits", "sleeves", "colors"];

function SectionTitle({ title, count }) {
  return (
    <span className="flex items-center gap-2">
      {title}
      {count > 0 && (
        <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-foreground px-1.5 text-[11px] font-semibold leading-none text-background">
          {count}
          <span className="sr-only"> selected</span>
        </span>
      )}
    </span>
  );
}

export function OptionList({ idPrefix, param, options, columns = 1, selected, onToggle }) {
  return (
    <ul className={cn("grid gap-x-3", columns === 2 ? "grid-cols-2" : "grid-cols-1")}>
      {options.map((option) => {
        const id = `${idPrefix}-${param}-${option.value}`.replace(/\s+/g, "-");
        return (
          <li key={option.value} className="flex items-center gap-2.5">
            <Checkbox
              id={id}
              checked={selected.includes(option.value)}
              onCheckedChange={() => onToggle(param, option.value)}
            />
            <label
              htmlFor={id}
              className="flex min-w-0 flex-1 cursor-pointer items-center gap-2 py-1.5 text-sm text-foreground/80 transition-colors hover:text-foreground"
            >
              {option.swatch && (
                <span
                  aria-hidden="true"
                  className="h-4 w-4 shrink-0 rounded-full border border-black/15"
                  style={{ background: option.swatch }}
                />
              )}
              <span className="truncate">{option.label}</span>
            </label>
          </li>
        );
      })}
    </ul>
  );
}

// The filter groups as an accordion. Controlled: `selected` comes from the
// URL and every tick calls `onToggle(param, value)`, so the desktop sidebar
// and the mobile sheet always show the same choices.
export function FilterPanel({ idPrefix, selected, onToggle, categories, categoriesStatus }) {
  const defaultOpen = [
    ...new Set([
      ...OPEN_BY_DEFAULT,
      ...FILTER_PARAMS.filter((param) => selected[param].length > 0),
    ]),
  ];
  const showCategories = categoriesStatus !== "ready" || categories.length > 0;

  return (
    <Accordion type="multiple" defaultValue={defaultOpen} className="w-full">
      {showCategories && (
        <AccordionItem value="categories">
          <AccordionTrigger className="py-3.5 text-sm font-semibold hover:no-underline">
            <SectionTitle title="Category" count={selected.categories.length} />
          </AccordionTrigger>
          <AccordionContent className="pb-3">
            {categoriesStatus === "loading" && (
              <div className="space-y-3 py-1" aria-hidden="true">
                {[0, 1, 2].map((i) => (
                  <div key={i} className="h-4 w-2/3 animate-pulse rounded bg-muted" />
                ))}
              </div>
            )}
            {categoriesStatus === "error" && (
              <p className="py-1 text-sm text-muted-foreground">
                Couldn&apos;t load the categories.
              </p>
            )}
            {categoriesStatus === "ready" && (
              <OptionList
                idPrefix={idPrefix}
                param="categories"
                options={categories.map((category) => ({
                  value: category._id,
                  label: category.name,
                }))}
                selected={selected.categories}
                onToggle={onToggle}
              />
            )}
          </AccordionContent>
        </AccordionItem>
      )}

      {OPTION_GROUPS.map((group) => (
        <AccordionItem key={group.param} value={group.param} className="last:border-b-0">
          <AccordionTrigger className="py-3.5 text-sm font-semibold hover:no-underline">
            <SectionTitle title={group.title} count={selected[group.param].length} />
          </AccordionTrigger>
          <AccordionContent className="pb-3">
            <OptionList
              idPrefix={idPrefix}
              param={group.param}
              options={group.options}
              columns={group.columns}
              selected={selected[group.param]}
              onToggle={onToggle}
            />
          </AccordionContent>
        </AccordionItem>
      ))}
    </Accordion>
  );
}
