import { Composition } from "remotion";
import { Demo } from "./Demo";
import timeline from "./timeline.json";

export const Root = () => (
  <Composition id="Demo" component={Demo} durationInFrames={timeline.total} fps={timeline.fps} width={1920} height={1080} />
);
