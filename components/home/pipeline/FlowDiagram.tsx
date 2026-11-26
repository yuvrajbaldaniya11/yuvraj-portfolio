import { flowCaption, flowNodes } from "@/content/pipeline";
import { Reveal } from "@/components/motion/Reveal";
import { cn } from "@/lib/utils";

/** Group the nodes by stage, preserving content order. */
function stages() {
  const out: (typeof flowNodes)[] = [];
  for (const node of flowNodes) (out[node.stage] ??= []).push(node);
  return out.filter(Boolean);
}

/**
 * Release-pipeline diagram (reference: the LangGraph flow figure in its lead
 * section). An ordered list of stages — a row with connecting arrows from
 * 900px, a vertical rail below that. Connectors are CSS (.flow-stage in
 * pipeline.css) so they never appear to a screen reader.
 */
export function FlowDiagram() {
  return (
    <Reveal y={22} duration={0.6} amount={0.15}>
      <figure className="rounded-lg border border-border bg-card/50 p-5 md:p-8">
        <ol className="flow-track">
          {stages().map((group, i) => (
            <li key={i} className="flow-stage">
              <span className="mono-label mb-2 block text-center uppercase text-muted-foreground min-[900px]:text-center">
                {String(i + 1).padStart(2, "0")}
              </span>
              <div className="flex flex-col gap-2">
                {group.map((node) => (
                  <div
                    key={node.id}
                    className={cn(
                      "rounded-md border px-3 py-2.5 text-center transition-colors duration-200",
                      node.accent
                        ? "border-primary/50 bg-primary/10"
                        : "border-border bg-background",
                    )}
                  >
                    <span
                      className={cn(
                        "block text-sm font-semibold leading-tight",
                        node.accent ? "text-accent" : "text-foreground",
                      )}
                    >
                      {node.label}
                    </span>
                    {node.detail && (
                      <span className="mono-label mt-1 block !text-[0.7rem] leading-tight text-muted-foreground">
                        {node.detail}
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </li>
          ))}
        </ol>
        <figcaption className="mt-6 text-sm leading-relaxed text-muted-foreground">{flowCaption}</figcaption>
      </figure>
    </Reveal>
  );
}
