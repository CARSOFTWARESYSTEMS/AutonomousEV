// The facility frame's origin is a building corner; scenes centre it on the world origin. Pure (no
// three.js), so DOM-only modules such as the scene list can use it without loading the renderer.
import { LAYOUT } from "@/lib/mission-antariksh/models/crfLayout";

export const FACILITY_OFFSET: [number, number, number] = [-LAYOUT.width / 2, 0, -LAYOUT.depth / 2];
