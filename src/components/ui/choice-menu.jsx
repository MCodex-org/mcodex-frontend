import { Fragment } from "react";
import { ChevronDown } from "lucide-react";
import { Button } from "./button";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuRadioGroup,
  DropdownMenuRadioItem, DropdownMenuTrigger,
} from "./dropdown-menu";

export function ChoiceMenu({ label, value, options, onChange, icon, placeholder, align = "end", ...props }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button type="button" variant="outline" aria-label={label} {...props}>
          {icon}
          <span className="truncate">{(!value && placeholder) || options.find(option => option.value === value)?.label}</span>
          <ChevronDown className="size-3.5 text-muted-foreground" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align={align} sideOffset={8} className="max-w-[90vw] min-w-40">
        <DropdownMenuRadioGroup value={value} onValueChange={onChange}>
          {options.map((item, index) => (
            <Fragment key={item.value}>
              {item.group && item.group !== options[index - 1]?.group && (
                <div className="px-2 pt-3 pb-1 text-xs font-semibold text-muted-foreground">{item.group}</div>
              )}
              <DropdownMenuRadioItem value={item.value} className="wrap-anywhere">{item.label}</DropdownMenuRadioItem>
            </Fragment>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
