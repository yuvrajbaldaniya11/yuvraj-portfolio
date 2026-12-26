import { RobotGuide } from "./RobotGuide";
import { buildGuideStops } from "./guide-stops";

/** Server wrapper: builds Byte's tour from the content and hands it to the client guide. */
export function Guide() {
  return <RobotGuide stops={buildGuideStops()} />;
}
