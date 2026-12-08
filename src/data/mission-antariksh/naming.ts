// Public naming rule for every Mission ANTARIKSH page (owner instruction, 8 December 2026): the
// public pages name no agency, company or other country. Where a name is needed, only India,
// Bharat, Gamyaa Aero Systems or EV.ENGINEER are used. The issuing body of the EoI is "the issuing
// agency"; its document number keeps its serial ("EoI No. 02/2026-27"). Every requirement still
// carries its page and section, so each statement traces to the source PDF unchanged.
//
// The registries call `neutralise` once at module load, in place, so object identities (and the
// generated documentation) stay consistent with what the pages show.

const RULES: [RegExp, string][] = [
  [/HSFC\/EoI\/02\/2026-27/g, "EoI No. 02/2026-27"],
  [/Human Space Flight Centre \(HSFC\), Indian Space Research Organisation, Department of Space, Government of India, Bengaluru/g, "the issuing agency, Government of India, Bengaluru"],
  [/Human Space Flight Centre \(HSFC\), ISRO/g, "the issuing agency, Government of India"],
  [/Human Space Flight Centre, ISRO, Bengaluru/g, "Government of India, Bengaluru"],
  [/Purchase and Stores Officer, HSFC, ATF Building, Doddenakundi \(URSC Sports Complex\), Karthik Nagar, Bengaluru 560037/g, "Purchase and Stores Officer of the issuing agency, Bengaluru (full postal address in the EoI, page 6)"],
  [/www\.isro\.gov\.in/g, "the issuing agency's website"],
  [/https:\/\/the issuing agency's website/g, "the issuing agency's website"],
  [/\b(?:ISRO or HSFC|HSFC or ISRO)\b/g, "any government agency"],
  [/\bapplicable ISRO procedures\b/g, "applicable government procedures"],
  [/\bHSFC responsibility\b/g, "Issuing-agency responsibility"],
  [/^(\d+) HSFC (\d+)$/g, "$1 Agency $2"],
  [/^HSFC (steering|technical evaluation)\b/g, "The agency's $1"],
  [/\b([Aa]n? (?:authorised )?|[Aa]uthorised |[Nn]o |or )HSFC\b/g, "$1agency"],
  [/\b(?:the )?HSFC (?=(?:mission|verification|certification|specifications|procedures?|team|committee|data|value)\b)/g, "agency "],
  [/\bHSFC-approved\b/g, "agency-approved"],
  [/\bHSFC-defined\b/g, "agency-defined"],
  [/\bHSFC-provided\b/g, "agency-provided"],
  [/\b[Tt]he HSFC\b/g, "the agency"],
  [/\bHSFC's\b/g, "the agency's"],
  [/\bHSFC\b/g, "the agency"],
  [/\bISRO's\b/g, "the agency's"],
  [/\bISRO\b/g, "the agency"],
  [/\biTelematics®?\s*/g, ""],
];

/** Sentence starts that a replacement left in lower case. */
const CAPITALISE = /(^|[.!?:]\s+)(the agency|the issuing agency|any government agency)/g;

export function neutral(text: string): string {
  let out = text;
  for (const [re, to] of RULES) out = out.replace(re, to);
  return out.replace(CAPITALISE, (_, lead: string, w: string) => `${lead}${w[0].toUpperCase()}${w.slice(1)}`);
}

/** Rewrites every string in a registry in place (arrays and plain objects; keys are untouched). */
export function neutralise<T>(value: T): T {
  const seen = new Set<object>();
  const walk = (v: unknown): unknown => {
    if (typeof v === "string") return neutral(v);
    if (!v || typeof v !== "object" || seen.has(v)) return v;
    seen.add(v);
    if (Array.isArray(v)) {
      for (let i = 0; i < v.length; i++) v[i] = walk(v[i]);
      return v;
    }
    const proto = Object.getPrototypeOf(v);
    if (proto !== Object.prototype && proto !== null) return v;
    const rec = v as Record<string, unknown>;
    for (const k of Object.keys(rec)) rec[k] = walk(rec[k]);
    return v;
  };
  walk(value);
  return value;
}

/** Names the public pages must not show (checked by the registry test). */
export const FORBIDDEN_PUBLIC_NAMES = /\b(ISRO|HSFC|URSC|NASA|SpaceX|JAXA|Roscosmos|iTelematics|CubeTwin|Soyuz|Apollo|Canadarm|Shuttle|Dragon|Orion|International Space Station|Russia|Russian|United States|USA|American|Japan|Japanese|Europe|European|China|Chinese)\b/;
