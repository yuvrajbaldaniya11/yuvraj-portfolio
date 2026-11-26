import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { site } from "@/content/site";

// Shared by app/opengraph-image.tsx and app/twitter-image.tsx.
// Static font instances (Satori cannot read variable fonts or woff2); OFL notices in assets/fonts/.
const fontDir = join(process.cwd(), "assets/fonts");
const fonts = Promise.all([
  readFile(join(fontDir, "Archivo-SemiExpanded-ExtraBold.ttf")),
  readFile(join(fontDir, "Archivo-Regular.ttf")),
  readFile(join(fontDir, "JetBrainsMono-Medium.ttf")),
]);

export const OG_SIZE = { width: 1200, height: 630 };

const C = {
  bg: "#131311",
  fg: "#EDEDE8",
  muted: "#A4A498",
  border: "#2C2C26",
  accent: "#4ADE80",
};

function Diamond({ size }: { size: number }) {
  return <div style={{ width: size, height: size, background: C.accent, transform: "rotate(45deg)" }} />;
}

/** 1200x630 brand card: mono eyebrow, display name with accent period, role, domain + timezone footer. */
export async function renderOgImage() {
  const [display, body, mono] = await fonts;
  const host = new URL(site.url).host;

  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        background: C.bg,
        color: C.fg,
        padding: "64px 72px 56px",
        fontFamily: "Archivo",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
        <Diamond size={16} />
        <div style={{ fontFamily: "JetBrains Mono", fontSize: 22, letterSpacing: "0.02em", color: C.accent }}>
          {site.hero.eyebrow}
        </div>
      </div>

      <div style={{ display: "flex", flexDirection: "column", marginTop: 64, flexGrow: 1 }}>
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            fontSize: 132,
            fontWeight: 800,
            lineHeight: 1,
            letterSpacing: "-0.035em",
          }}
        >
          <span>{site.firstName}</span>
          <span style={{ display: "flex" }}>
            {site.lastName}
            <span style={{ color: C.accent }}>.</span>
          </span>
        </div>
        <div style={{ marginTop: 36, fontSize: 34, color: C.muted }}>{site.role}</div>
      </div>

      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          borderTop: `1px solid ${C.border}`,
          paddingTop: 28,
          fontFamily: "JetBrains Mono",
          fontSize: 20,
          letterSpacing: "0.02em",
          color: C.muted,
        }}
      >
        <span>{host}</span>
        <span>{site.hero.meta}</span>
      </div>
    </div>,
    {
      ...OG_SIZE,
      fonts: [
        { name: "Archivo", data: display, weight: 800, style: "normal" },
        { name: "Archivo", data: body, weight: 400, style: "normal" },
        { name: "JetBrains Mono", data: mono, weight: 500, style: "normal" },
      ],
    },
  );
}
