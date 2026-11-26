import { ImageResponse } from "next/og";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

/** Home-screen icon: the header's accent diamond on the dark background. */
export default function AppleIcon() {
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: "#131311",
      }}
    >
      <div style={{ width: 84, height: 84, background: "#4ADE80", transform: "rotate(45deg)" }} />
    </div>,
    size,
  );
}
