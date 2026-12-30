// Per-episode scenes (one persistent visual world each). Kinds are "<name>_world" in script.json.
import type React from "react";
import type { VisualProps } from "../visuals";
import { AirlineWorld } from "./airline";
import { CheckoutWorld } from "./checkout";
import { CourtWorld } from "./court";
import { FlatteryWorld } from "./flattery";
import { ContextWorld } from "./context";
import { CrosswalkWorld } from "./crosswalk";
import { HubWorld } from "./hub";
import { PursuitWorld } from "./pursuit";
import { StealthWorld } from "./stealth";
import { TankWorld } from "./tank";
import { TrafficWorld } from "./traffic";

export const WORLDS: Record<string, React.FC<VisualProps>> = {
  airline_world: AirlineWorld,
  checkout_world: CheckoutWorld,
  court_world: CourtWorld,
  flattery_world: FlatteryWorld,
  context_world: ContextWorld,
  crosswalk_world: CrosswalkWorld,
  hub_world: HubWorld,
  pursuit_world: PursuitWorld,
  stealth_world: StealthWorld,
  tank_world: TankWorld,
  traffic_world: TrafficWorld,
};
