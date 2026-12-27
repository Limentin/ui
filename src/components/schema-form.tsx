import { PlusIcon, XIcon } from "lucide-react";
import { type ReactNode, useId, useState } from "react";
import { useTranslations } from "use-intl";

import { About } from "@/components/about";
import { Button } from "@/components/ui/button";
import { Input, NativeSelect, Textarea } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { emptyValue, firstValue, isObject, type Option, type Shape, shapeFor } from "@/lib/schema";
import { summaryOf } from "@/lib/summary";
import { cn } from "@/lib/utils";
import type { Json, JsonObject } from "@/types/config";

interface FieldProps<S extends Shape = Shape> {
  shape: S;
  value: Json;
  onChange: (value: Json) => void;
  /** Links the field to its label. */
  id?: string;
  label: string;
  /** Options that can't be changed here. */
  fixed?: readonly string[];
}

type Kind<K extends Shape["kind"]> = Extract<Shape, { kind: K }>;

/** A form for anything in the config, made from the description that the gateway gives. */
export function SchemaField(props: FieldProps) {
  const { shape, value, onChange, id, label } = props;
  switch (shape.kind) {
    case "text":
      return (
        <Input
          id={id}
          aria-label={label}
          value={typeof value === "string" ? value : ""}
          onChange={(event) => onChange(event.target.value)}
        />
      );
    case "whole":
    case "number":
      return <NumberField {...props} step={shape.kind === "whole" ? 1 : "any"} />;
    case "switch":
      return (
        <Switch id={id} aria-label={label} checked={value === true} onCheckedChange={onChange} />
      );
    case "words":
      return (
        <NativeSelect
          id={id}
          aria-label={label}
          value={String(value)}
          onChange={(event) => onChange(event.target.value)}
        >
          {shape.words.map((word) => (
            <option key={word}>{word}</option>
          ))}
        </NativeSelect>
      );
    case "list":
      return <ListField {...props} shape={shape} />;
    case "table":
      return <TableField {...props} shape={shape} />;
    case "map":
      return <MapField {...props} shape={shape} />;
    case "either":
      return <EitherField {...props} shape={shape} />;
    case "anything":
      return <JsonField {...props} />;
  }
}

/** Only tells about numbers, not about what somebody is still typing. */
function NumberField({ value, onChange, id, label, step }: FieldProps & { step: number | "any" }) {
  return (
    <Input
      id={id}
      aria-label={label}
      type="number"
      step={step}
      className="max-w-48"
      defaultValue={typeof value === "number" ? value : undefined}
      onChange={({ target }) => {
        if (target.value !== "" && Number.isFinite(target.valueAsNumber)) {
          onChange(target.valueAsNumber);
        }
      }}
    />
  );
}

/** For the few options that can hold anything. */
export function JsonField({ value, onChange, id, label }: Omit<FieldProps, "shape">) {
  const t = useTranslations("form");
  const [text, setText] = useState(() => JSON.stringify(value, null, 2));
  const [isWrong, setIsWrong] = useState(false);
  return (
    <>
      <Textarea
        id={id}
        aria-label={label}
        aria-invalid={isWrong}
        spellCheck={false}
        className="min-h-60 font-mono text-xs"
        value={text}
        onChange={({ target }) => {
          setText(target.value);
          try {
            onChange(JSON.parse(target.value) as Json);
            setIsWrong(false);
          } catch {
            setIsWrong(true);
          }
        }}
      />
      {isWrong && <p className="text-xs text-destructive">{t("notJson")}</p>}
    </>
  );
}

function EitherField({ shape, value, ...rest }: FieldProps<Kind<"either">>) {
  const t = useTranslations("form");
  const used = shapeFor(value, shape.shapes);
  if (!used) return null;
  return (
    <div className="grid gap-2">
      <NativeSelect
        aria-label={t("writtenAs", { option: rest.label })}
        className="w-fit"
        value={shape.shapes.indexOf(used)}
        onChange={({ target }) => {
          const next = shape.shapes[Number(target.value)];
          if (next) rest.onChange(convert(value, next));
        }}
      >
        {shape.shapes.map((one, index) => (
          <option key={index} value={index}>
            {t(`kinds.${one.kind}`)}
          </option>
        ))}
      </NativeSelect>
      <SchemaField {...rest} shape={used} value={value} />
    </div>
  );
}

/** Keeps what was typed when a short way of writing becomes a longer one. */
function convert(value: Json, shape: Shape): Json {
  const empty = emptyValue(shape);
  if (shape.kind === "list" && !Array.isArray(value)) return [value];
  if (shape.kind === "table" && isObject(empty) && typeof value === "string") {
    const first = shape.options.find((option) => option.isRequired);
    if (first) return { ...empty, [first.name]: value };
  }
  if (Array.isArray(value) && typeof value[0] === typeof empty) return value[0] ?? empty;
  return empty;
}

function ListField({ shape, value, onChange, label }: FieldProps<Kind<"list">>) {
  const t = useTranslations("form");
  const entries = Array.isArray(value) ? value : [];
  const set = (index: number, entry: Json) => onChange(entries.with(index, entry));
  return (
    <div className="grid gap-2">
      {entries.map((entry, index) => (
        <Entry
          key={`${entries.length}-${index}`}
          title={summaryOf(entry) || t("entry", { number: index + 1 })}
          isLarge={isObject(entry)}
          onRemove={() => onChange(entries.toSpliced(index, 1))}
        >
          <SchemaField
            shape={shape.items}
            value={entry}
            onChange={(next) => set(index, next)}
            label={`${label} ${index + 1}`}
          />
        </Entry>
      ))}
      <Button
        variant="outline"
        size="sm"
        className="w-fit"
        onClick={() => onChange([...entries, emptyValue(shape.items)])}
      >
        <PlusIcon />
        {t("add", { what: label })}
      </Button>
    </div>
  );
}

interface EntryProps {
  title: string;
  isLarge: boolean;
  onRemove: () => void;
  children: ReactNode;
}

function Entry({ title, isLarge, onRemove, children }: EntryProps) {
  const t = useTranslations("form");
  const remove = (
    <Button
      variant="ghost"
      size="icon"
      aria-label={t("remove", { what: title })}
      onClick={onRemove}
    >
      <XIcon />
    </Button>
  );
  if (!isLarge) {
    return (
      <div className="flex items-start gap-1">
        <div className="min-w-0 flex-1">{children}</div>
        {remove}
      </div>
    );
  }
  return (
    <div className="flex items-start gap-1">
      <details className="min-w-0 flex-1 rounded-md border">
        <summary className="truncate px-3 py-2 font-mono text-xs">{title}</summary>
        <div className="border-t p-3">{children}</div>
      </details>
      {remove}
    </div>
  );
}

function TableField({ shape, value, onChange, label, fixed = [] }: FieldProps<Kind<"table">>) {
  const table = isObject(value) ? value : {};
  const options = shape.options.filter(({ name }) => !fixed.includes(name));
  const used = options.filter(({ name }) => name in table);
  const unused = options.filter(({ name }) => !(name in table));
  return (
    <div className="grid gap-4">
      {used.map((option) => (
        <OptionField
          key={option.name}
          option={option}
          value={table[option.name] ?? null}
          onChange={(next) => onChange({ ...table, [option.name]: next })}
          onRemove={() => onChange(without(table, option.name))}
        />
      ))}
      {unused.length > 0 && (
        <AddOption
          label={label}
          options={unused}
          onAdd={(option) => onChange({ ...table, [option.name]: firstValue(option) })}
        />
      )}
    </div>
  );
}

const without = (table: JsonObject, name: string): JsonObject =>
  Object.fromEntries(Object.entries(table).filter(([key]) => key !== name));

interface OptionFieldProps {
  option: Option;
  value: Json;
  onChange: (value: Json) => void;
  onRemove: () => void;
}

function OptionField({ option, value, onChange, onRemove }: OptionFieldProps) {
  const t = useTranslations("form");
  const shape = option.shape();
  const id = useId();
  return (
    <div className="grid gap-1.5">
      <div className="flex items-center justify-between gap-2">
        <Label htmlFor={id} className="font-mono text-xs">
          {option.name}
        </Label>
        {!option.isRequired && (
          <Button
            variant="ghost"
            size="icon"
            aria-label={t("remove", { what: option.name })}
            onClick={onRemove}
          >
            <XIcon />
          </Button>
        )}
      </div>
      <About text={option.about} className="-mt-1" />
      <div className={cn(shape.kind === "table" && "border-l pl-4")}>
        <SchemaField id={id} shape={shape} value={value} onChange={onChange} label={option.name} />
      </div>
    </div>
  );
}

interface AddOptionProps {
  options: Option[];
  onAdd: (option: Option) => void;
  label: string;
}

function AddOption({ options, onAdd, label }: AddOptionProps) {
  const t = useTranslations("form");
  return (
    <NativeSelect
      aria-label={t("addOptionTo", { what: label })}
      className="w-fit max-w-full text-muted-foreground"
      value=""
      onChange={({ target }) => {
        const option = options.find(({ name }) => name === target.value);
        if (option) onAdd(option);
      }}
    >
      <option value="">{t("addOption")}</option>
      {options.map(({ name, about }) => (
        <option key={name} value={name}>
          {t("optionAndAbout", { name, about: about.split(/[.\n]/)[0] ?? "" })}
        </option>
      ))}
    </NativeSelect>
  );
}

function MapField({ shape, value, onChange, label }: FieldProps<Kind<"map">>) {
  const t = useTranslations("form");
  const [name, setName] = useState("");
  const table = isObject(value) ? value : {};
  const add = () => {
    onChange({ ...table, [name]: emptyValue(shape.values) });
    setName("");
  };
  return (
    <div className="grid gap-2">
      {Object.entries(table).map(([key, entry]) => (
        <div key={key} className="flex items-start gap-2">
          <span className="w-2/5 truncate py-2 font-mono text-xs" title={key}>
            {key}
          </span>
          <div className="min-w-0 flex-1">
            <SchemaField
              shape={shape.values}
              value={entry}
              onChange={(next) => onChange({ ...table, [key]: next })}
              label={`${label} ${key}`}
            />
          </div>
          <Button
            variant="ghost"
            size="icon"
            aria-label={t("remove", { what: key })}
            onClick={() => onChange(without(table, key))}
          >
            <XIcon />
          </Button>
        </div>
      ))}
      <div className="flex gap-2">
        <Input
          aria-label={t("newName", { option: label })}
          placeholder={t("newName", { option: label })}
          className="max-w-60"
          value={name}
          onChange={(event) => setName(event.target.value)}
        />
        <Button variant="outline" disabled={name === "" || name in table} onClick={add}>
          <PlusIcon />
          {t("addOne")}
        </Button>
      </div>
    </div>
  );
}
