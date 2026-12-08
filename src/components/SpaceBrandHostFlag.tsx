import { SPACE_HEADER_BRANDS } from "@/data/space-host-brands";

/**
 * Marks <html data-space-brand="…"> before first paint on a host with its own
 * Space header brand ("stellr" on aerospace.stellrspace.com, "gamyaa" on
 * aerospace.gamyaa.in), so the header shows that brand from the start instead
 * of switching after hydration. Pages are static, so the server cannot know
 * the host; this inline script can.
 */
export default function SpaceBrandHostFlag() {
  const brands = Object.fromEntries(SPACE_HEADER_BRANDS.flatMap((b) => b.hosts.map((host) => [host, b.id])));
  const script = `(function(){try{var brands=${JSON.stringify(brands)};var h=location.hostname.toLowerCase().replace(/\\.$/,"");if(Object.prototype.hasOwnProperty.call(brands,h))document.documentElement.setAttribute("data-space-brand",brands[h])}catch(e){}})();`;
  return <script dangerouslySetInnerHTML={{ __html: script }} />;
}
