// The generic Engineering Studio for SsET 13 is replaced by the Engineering mode of the dedicated page.
import { redirect } from "next/navigation";

export default function OrbitalProjectionStudio() {
  redirect("/space/human-spaceflight/projects/orbital-projection-screen#engineering/hardware");
}
