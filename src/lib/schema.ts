import type { Json, JsonObject } from "@/types/config";
import type { Schema } from "@/types/schema";

/** How an option can be written, as the form needs to know it. */
export type Shape =
  | { kind: "text" | "number" | "whole" | "switch" | "anything" }
  | { kind: "words"; words: string[] }
  | { kind: "list"; items: Shape }
  | { kind: "table"; options: Option[]; name: string }
  | { kind: "map"; values: Shape }
  | { kind: "either"; shapes: Shape[] };

export interface Option {
  name: string;
  about: string;
  usual?: Json;
  isRequired: boolean;
  /** Read later, because tables can have tables of their own kind in them. */
  shape: () => Shape;
}

function follow(schema: Schema, root: Schema): Schema {
  const inside = schema.allOf?.[0];
  if (inside) return { ...schema, ...follow(inside, root), description: schema.description };
  const name = schema.$ref?.replace("#/definitions/", "");
  const target = name === undefined ? undefined : root.definitions?.[name];
  return target ? follow(target, root) : schema;
}

export function shapeOf(schema: Schema, root: Schema): Shape {
  const found = follow(schema, root);
  if (found.anyOf) return { kind: "either", shapes: found.anyOf.map((one) => shapeOf(one, root)) };
  if (found.enum) return { kind: "words", words: found.enum };
  switch (found.type) {
    case "string":
      return { kind: "text" };
    case "integer":
      return { kind: "whole" };
    case "number":
      return { kind: "number" };
    case "boolean":
      return { kind: "switch" };
    case "array":
      return { kind: "list", items: shapeOf(found.items ?? {}, root) };
    case "object":
      if (found.properties) {
        return { kind: "table", options: optionsOf(found, root), name: found.description ?? "" };
      }
      if (typeof found.additionalProperties === "object") {
        return { kind: "map", values: shapeOf(found.additionalProperties, root) };
      }
      return { kind: "anything" };
    default:
      return { kind: "anything" };
  }
}

function optionsOf(schema: Schema, root: Schema): Option[] {
  return Object.entries(schema.properties ?? {}).map(([name, option]) => ({
    name,
    about: option.description ?? "",
    usual: option.default,
    isRequired: schema.required?.includes(name) ?? false,
    shape: () => shapeOf(option, root),
  }));
}

/** Which of several ways to write an option this value uses. */
export function shapeFor(value: Json, shapes: Shape[]): Shape | undefined {
  return shapes.find((shape) => fits(value, shape)) ?? shapes[0];
}

export function fits(value: Json, shape: Shape): boolean {
  switch (shape.kind) {
    case "text":
    case "words":
      return typeof value === "string";
    case "whole":
    case "number":
      return typeof value === "number";
    case "switch":
      return typeof value === "boolean";
    case "list":
      return Array.isArray(value);
    case "table":
    case "map":
      return isObject(value);
    case "either":
      return shapes(shape).some((one) => fits(value, one));
    case "anything":
      return true;
  }
}

const shapes = (shape: Shape): Shape[] => (shape.kind === "either" ? shape.shapes : [shape]);

export function isObject(value: Json | undefined): value is JsonObject {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** What an option begins with when somebody adds it. */
export function firstValue(option: Option): Json {
  return option.usual ?? emptyValue(option.shape());
}

export function emptyValue(shape: Shape): Json {
  switch (shape.kind) {
    case "text":
      return "";
    case "words":
      return shape.words[0] ?? "";
    case "whole":
    case "number":
      return 1;
    case "switch":
      return true;
    case "list":
      return [];
    case "table":
      return Object.fromEntries(
        shape.options.filter((one) => one.isRequired).map((one) => [one.name, firstValue(one)]),
      );
    case "map":
    case "anything":
      return {};
    case "either":
      return shape.shapes[0] ? emptyValue(shape.shapes[0]) : "";
  }
}
