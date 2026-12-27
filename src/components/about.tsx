import { cn } from "@/lib/utils";

/** What the gateway says about a setting. Words between backticks are written as in the config. */
export function About({ text, className }: { text: string; className?: string }) {
  return (
    <p className={cn("text-xs text-muted-foreground", className)}>
      {text.split("`").map((part, index) =>
        index % 2 ? (
          <code key={index} className="rounded bg-muted px-1">
            {part}
          </code>
        ) : (
          part
        ),
      )}
    </p>
  );
}
