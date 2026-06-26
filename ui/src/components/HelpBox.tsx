import { ChevronDown, ChevronRight, HelpCircle } from "lucide-react";
import { useUiStore } from "@/stores/ui-store";
import { statusClassNames } from "@/design-system/tokens";
import { cn } from "@/shared/lib/utils";

export interface HelpBoxSection {
  title: string;
  body?: string;
  items?: readonly string[];
}

export interface HelpBoxGlossaryEntry {
  term: string;
  definition: string;
}

export interface HelpBoxContent {
  intro?: string;
  paragraphs?: readonly string[];
  sections?: readonly HelpBoxSection[];
  glossary?: {
    title: string;
    entries: readonly HelpBoxGlossaryEntry[];
  };
}

export type HelpBoxBody = string | readonly string[] | HelpBoxContent;

/**
 * „Was muss ich hier eintragen?"-Infobox je Editor (docs/17 §3.4, Teil B5).
 * Einklappbar; der Zustand wird je Bereich gemerkt (ui-store, persistiert).
 * Inhalte kommen aus dem i18n-Katalog — niemals Engine-Texte.
 */
export function HelpBox({
  id,
  title,
  body,
  defaultCollapsed = true,
  className,
}: {
  /** Stabiler Bereichsschlüssel (z. B. "precision"). */
  id: string;
  title: string;
  body: HelpBoxBody;
  /**
   * Startzustand, solange der Nutzer die Box noch nie auf-/zugeklappt hat.
   * Standard: eingeklappt — Hilfe wird bewusst aufgerufen, nicht aufgedrängt.
   */
  defaultCollapsed?: boolean;
  className?: string;
}) {
  const collapsed = useUiStore((s) => s.helpBoxCollapsed[id] ?? defaultCollapsed);
  const setCollapsed = useUiStore((s) => s.setHelpBoxCollapsed);
  const contentId = `${id}-help-content`;
  const preview = collapsed ? getHelpPreview(body) : null;

  return (
    <section
      className={cn("rounded-md border text-sm", statusClassNames.info.subtleSurface, className)}
      aria-label={title}
    >
      <button
        type="button"
        onClick={() => setCollapsed(id, !collapsed)}
        aria-expanded={!collapsed}
        aria-controls={contentId}
        className="flex w-full items-start gap-2 px-3 py-2 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <HelpCircle className="mt-0.5 size-4 shrink-0 text-info" aria-hidden />
        <span className="min-w-0 flex-1">
          <span className="block font-medium text-foreground">{title}</span>
          {preview ? (
            <span className="mt-0.5 block overflow-hidden text-ellipsis whitespace-nowrap text-xs font-normal text-muted-foreground">
              {preview}
            </span>
          ) : null}
        </span>
        {collapsed ? (
          <ChevronRight className="mt-0.5 size-4 text-muted-foreground" aria-hidden />
        ) : (
          <ChevronDown className="mt-0.5 size-4 text-muted-foreground" aria-hidden />
        )}
      </button>
      {!collapsed ? (
        <div id={contentId} className="space-y-3 px-3 pb-3 pl-9 leading-relaxed text-muted-foreground">
          <HelpBoxBodyView body={body} />
        </div>
      ) : null}
    </section>
  );
}

function getHelpPreview(body: HelpBoxBody): string | null {
  if (typeof body === "string") return body;
  if (Array.isArray(body)) return body[0] ?? null;
  const content = body as HelpBoxContent;
  if (content.intro) return content.intro;
  return content.paragraphs?.[0] ?? content.sections?.[0]?.body ?? content.sections?.[0]?.items?.[0] ?? null;
}

function HelpBoxBodyView({ body }: { body: HelpBoxBody }) {
  if (typeof body === "string") {
    return <p>{body}</p>;
  }

  if (Array.isArray(body)) {
    return (
      <>
        {body.map((paragraph) => (
          <p key={paragraph}>{paragraph}</p>
        ))}
      </>
    );
  }

  const content = body as HelpBoxContent;

  return (
    <>
      {content.intro ? <p>{content.intro}</p> : null}
      {content.paragraphs?.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
      {content.sections?.map((section) => (
        <section key={section.title} className="space-y-1">
          <h3 className="text-xs font-semibold uppercase text-foreground">{section.title}</h3>
          {section.body ? <p>{section.body}</p> : null}
          {section.items && section.items.length > 0 ? (
            <ul className="list-disc space-y-1 pl-4">
              {section.items.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          ) : null}
        </section>
      ))}
      {content.glossary ? (
        <section className="space-y-2">
          <h3 className="text-xs font-semibold uppercase text-foreground">{content.glossary.title}</h3>
          <dl className="grid gap-2 sm:grid-cols-[12rem_1fr]">
            {content.glossary.entries.map((entry) => (
              <div key={entry.term} className="contents">
                <dt className="font-medium text-foreground">{entry.term}</dt>
                <dd>{entry.definition}</dd>
              </div>
            ))}
          </dl>
        </section>
      ) : null}
    </>
  );
}
