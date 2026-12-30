import { continueRender, delayRender } from "remotion";
import inter500 from "@fontsource/inter/files/inter-latin-500-normal.woff2";
import inter600 from "@fontsource/inter/files/inter-latin-600-normal.woff2";
import inter800 from "@fontsource/inter/files/inter-latin-800-normal.woff2";
import inter900 from "@fontsource/inter/files/inter-latin-900-normal.woff2";

// Fonts ship inside the bundle via @fontsource (SIL OFL): no network needed at render time.
const FACES = [
  { weight: "500", url: inter500 },
  { weight: "600", url: inter600 },
  { weight: "800", url: inter800 },
  { weight: "900", url: inter900 },
];

let started = false;

/** Load every Inter face once; rendering waits (delayRender) until they are ready. */
export function loadFonts(): void {
  if (started || typeof document === "undefined") return;
  started = true;
  const handle = delayRender("fonts", { timeoutInMilliseconds: 60000 });
  Promise.all(
    FACES.map(async (f) => {
      const face = new FontFace("Inter", `url(${f.url}) format("woff2")`, { weight: f.weight });
      await face.load();
      document.fonts.add(face);
    }),
  )
    .catch((err) => console.error("font load failed", err))
    .finally(() => continueRender(handle));
}
