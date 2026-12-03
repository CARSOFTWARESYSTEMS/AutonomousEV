/**
 * Canonical registry of verified, publicly intentional facts about the
 * entities this site discusses: EV.ENGINEER (brand/platform), the legal
 * companies behind it and behind Sudarshana Karkala, EV Society, Sudarshana
 * Karkala himself, the internship programme, and the public business
 * contact point.
 *
 * This is the single source of truth for names, legal names, canonical
 * URLs, verified contact fields and `sameAs` links used across metadata and
 * JSON-LD. Do not duplicate these values inline in page components — import
 * from here instead, and extend `src/lib/structured-data/entities.ts`
 * (the JSON-LD node builders) if a page needs a graph node for one of these
 * entities.
 *
 * Every field here has been verified against content already live and
 * intentionally public elsewhere in this repository (see the comments on
 * each entity). Nothing here is invented. In particular:
 *  - No email address is recorded for Sudarshana Karkala personally — only
 *    his published phone number and LinkedIn profile are verified-public.
 *  - EV.ENGINEER is modelled as a Brand/platform, not a legal entity.
 */

export type PublicEntity = {
  id: string;
  type: "Person" | "Organization" | "Brand" | "Program";
  name: string;
  legalName?: string;
  description: string;
  canonicalUrl: string;
  publicEmail?: string;
  publicTelephone?: string;
  publicLocation?: string;
  logoUrl?: string;
  imageUrl?: string;
  sameAs?: string[];
  knowsAbout?: string[];
  affiliations?: string[];
};

export const SITE_URL = "https://autonomous.ev.engineer";

/**
 * EV.ENGINEER — the platform/brand this site operates under. Verified via
 * the site's own home page, /trust-center, /space (nav credits both
 * "EV.ENGINEER" and "EV Society") and layout.tsx metadata. Deliberately
 * typed "Brand", not "Organization" — the repo does not establish
 * EV.ENGINEER as a separate registered legal entity.
 */
export const EV_ENGINEER: PublicEntity = {
  id: `${SITE_URL}/#brand`,
  type: "Brand",
  name: "EV.ENGINEER",
  description:
    "EV.ENGINEER is an engineering-education platform and brand publishing content, internships and student project tracks in EV battery systems, autonomous vehicles, cybersecurity, aerospace and space engineering.",
  canonicalUrl: `${SITE_URL}/`,
};

/**
 * iTelematics Software Private Limited — verified as the legal operator of
 * the EV.ENGINEER platform via /contact (published company name, email,
 * phone and address). The home page names it in its closing call to action;
 * its hero badge now names ISHAVASYAM.ORG - SPACE STATION instead.
 */
export const ITELEMATICS: PublicEntity = {
  id: "https://itelematics.com/#organization",
  type: "Organization",
  name: "iTelematics Software Private Limited",
  legalName: "iTelematics Software Private Limited",
  description:
    "iTelematics Software Private Limited is the company that publishes its contact details on autonomous.ev.engineer/contact as the operator of the EV.ENGINEER platform.",
  canonicalUrl: "https://itelematics.com/",
  publicEmail: "info@iTelematics.com",
  publicTelephone: "+91 91082 06147",
  publicLocation: "Bhoganahalli, Bangalore - 560103, India",
};

/**
 * ISHAVASYAM.ORG — the organisation the Space initiative belongs to. The name
 * is always written exactly so. The URL is the one already published on
 * /space/space-station. Nothing further (legal form, contact) is recorded,
 * because nothing further is published on this site.
 */
export const ISHAVASYAM: PublicEntity = {
  id: "https://ishavasyam.org/#organization",
  type: "Organization",
  name: "ISHAVASYAM.ORG",
  description:
    "ISHAVASYAM.ORG is the organisation behind the Space initiative published on this site: an education, research and engineering initiative.",
  canonicalUrl: "https://ishavasyam.org/",
};

/**
 * EV Society — a separate community/educational initiative, credited on the
 * workshop gallery, the Trust Center and the rocketry workshop guide's own
 * "EV Society / EV.ENGINEER" attribution. It does not own or operate the
 * Space initiative, which is an ISHAVASYAM.ORG initiative (see above). Not
 * described as a registered Section 8 company anywhere on this site, so it is
 * not claimed here either.
 */
export const EV_SOCIETY: PublicEntity = {
  id: "https://www.evsociety.org/#organization",
  type: "Organization",
  name: "EV Society",
  description:
    "EV Society is a community and educational initiative, distinct from EV.ENGINEER, credited on this site's workshop and community content.",
  canonicalUrl: "https://www.evsociety.org/",
};

/**
 * Sudarshana Karkala — verified public professional facts only. Phone
 * number is the same +91 9845561518 already published on his behalf across
 * multiple existing pages (si-ems, battery-fire-prevention,
 * battery-pack-design, ev-help-agent, battery-cybersecurity, the rocketry
 * page's author block). LinkedIn is his one verified social profile,
 * confirmed working across the same pages. Topmate is verified via
 * /trust-center's source configuration and PrerequisitesSection. No email
 * address is recorded for him personally — none is published anywhere in
 * this repository.
 */
export const SUDARSHANA_KARKALA: PublicEntity = {
  id: `${SITE_URL}/about/sudarshana-karkala#person`,
  type: "Person",
  name: "Sudarshana Karkala",
  // The relationships of his profile page: Founder of ISHAVASYAM.ORG, and EV.ENGINEER as the engineering identity of
  // his team (not "founder of EV.ENGINEER"). His consulting is work he does, not a position at any one organisation,
  // so no organisation is named for it here. No length of experience is stated, so it cannot be read as Space or Aerospace experience.
  description:
    "Sudarshana Karkala is a technology leader and systems architect working across Space, Aerospace, Digital Twins, Cybersecurity, Electric Vehicles and intelligent energy systems. He is the Founder of ISHAVASYAM.ORG; EV.ENGINEER is the engineering identity of his team and the projects they build together. His background spans engineering leadership, software architecture, cybersecurity, connected systems and engineering consulting, and he mentors engineering students.",
  canonicalUrl: `${SITE_URL}/about/sudarshana-karkala`,
  publicTelephone: "+91 9845561518",
  imageUrl: `${SITE_URL}/SudarshanaKarkala.jpg`,
  sameAs: ["https://www.linkedin.com/in/sudarshanakarkala/", "https://topmate.io/sudarshana_karkala"],
  // A short list of subjects, each one named on his profile page. A subject here is not a claim of
  // flight, operational-spacecraft or physical-engine experience: the project pages say how mature each piece of work is.
  knowsAbout: [
    "Engineering Leadership",
    "Systems Architecture",
    "Software Engineering",
    "Cybersecurity",
    "Aerospace Cybersecurity",
    "Embedded Systems",
    "IoT",
    "GenAI for Engineering",
    "EV Battery Intelligence",
    "Digital Twins",
    "Space Systems Engineering",
    "Satellite Engineering",
    "Rocket & Propulsion Systems",
    "Spacecraft Health Management",
    "Aerospace Engineering Research",
    "Engineering Consulting",
    "Engineering Ecosystem Development",
    "Industry–Academia Engagement",
    "Engineering Education",
    "Student Mentorship",
  ],
  // A consulting engagement is not an affiliation, so iTelematics is not one of his.
  affiliations: [ISHAVASYAM.canonicalUrl, EV_ENGINEER.canonicalUrl],
};

/**
 * Tanuja Jadhav — Lead Researcher · EV.ENGINEER™ for the AegisCAN internship
 * project (/internships/AegisCAN). She initiated and leads AegisCAN. Role,
 * affiliation and profile links are sourced from the approved AegisCAN
 * researcher-attribution brief; this site has no separate internal profile
 * page for her, so `canonicalUrl` points at the AegisCAN research-team
 * section, and `id` uses her EV Society research profile as the stable
 * external identity anchor.
 */
export const TANUJA_JADHAV: PublicEntity = {
  id: "https://www.evsociety.org/projects/battery-safety-systems/candidates/tanujajadhav#person",
  type: "Person",
  name: "Tanuja Jadhav",
  description:
    "Tanuja Jadhav leads the AegisCAN initiative on EV.ENGINEER, including project direction, student research coordination and development of the Battery–BMS–BESS–CAN engineering learning framework.",
  canonicalUrl: `${SITE_URL}/internships/AegisCAN#research-team`,
  sameAs: [
    "https://www.linkedin.com/in/tanuja-jadhav-049431398/",
    "https://www.evsociety.org/projects/battery-safety-systems/candidates/tanujajadhav",
  ],
  knowsAbout: ["AegisCAN project research direction", "Battery/BMS/BESS/CAN engineering education"],
  affiliations: [EV_ENGINEER.canonicalUrl],
};

/**
 * Bhavya Naga Sai Parvathi Kshatri — Cybersecurity Researcher · EV.ENGINEER™
 * for AegisCAN. Role, professional focus and profile link are sourced from
 * the approved AegisCAN researcher-attribution brief. No internal profile
 * page exists for her on this site, so `id`/`canonicalUrl` follow the same
 * pattern as Tanuja Jadhav above.
 */
export const BHAVYA_KSHATRI: PublicEntity = {
  id: "https://www.linkedin.com/in/bhavya-naga-sai-parvathi-kshatri#person",
  type: "Person",
  name: "Bhavya Naga Sai Parvathi Kshatri",
  description:
    "Bhavya Naga Sai Parvathi Kshatri contributes to the AegisCAN cybersecurity research track on EV.ENGINEER, including threat analysis, security monitoring, anomaly investigation and defensive cybersecurity concepts relevant to CAN-based systems.",
  canonicalUrl: `${SITE_URL}/internships/AegisCAN#research-team`,
  sameAs: ["https://www.linkedin.com/in/bhavya-naga-sai-parvathi-kshatri"],
  knowsAbout: ["Cybersecurity", "AI SOC analysis", "Threat detection and alert investigation"],
  affiliations: [EV_ENGINEER.canonicalUrl],
};

/**
 * Harsh Yadav — Co-Researcher · EV.ENGINEER™ for AegisCAN, with a research
 * specialization in aerospace cybersecurity and current engineering project
 * work in aerospace quality management / AS9102 First Article Inspection.
 * Role, specialization and profile link are sourced from the approved
 * AegisCAN researcher-attribution brief. No internal profile page exists for
 * him on this site, so `id`/`canonicalUrl` follow the same pattern as the
 * other AegisCAN researchers above.
 */
export const HARSH_YADAV: PublicEntity = {
  id: "https://www.linkedin.com/in/harsh-yadav-871a0a26b/#person",
  type: "Person",
  name: "Harsh Yadav",
  description:
    "Harsh Yadav contributes to AegisCAN research with a focus on aerospace cybersecurity and engineering practices relevant to safety-critical and mission-critical systems. His current project work also includes aerospace quality-management workflows and AS9102 First Article Inspection (FAI).",
  canonicalUrl: `${SITE_URL}/internships/AegisCAN#research-team`,
  sameAs: ["https://www.linkedin.com/in/harsh-yadav-871a0a26b/"],
  knowsAbout: ["Aerospace cybersecurity", "Aerospace quality management", "AS9102 First Article Inspection (FAI)"],
  affiliations: [EV_ENGINEER.canonicalUrl],
};

/**
 * Dr. Shilajit Das — battery degradation researcher, National Institute of
 * Technology Karnataka (NITK), Surathkal. Contributes research perspective
 * to the EV Auto Rickshaw simulator (/internships/evAutoRickshaw) via the
 * page's "About the Researchers" section. No internal profile page exists
 * for him on this site, so `id`/`canonicalUrl` follow the same
 * LinkedIn-anchored pattern as the other externally-affiliated researchers
 * above (Bhavya Kshatri, Harsh Yadav). He is independently affiliated with
 * NITK Surathkal, not with EV.ENGINEER — do not attribute an EV.ENGINEER
 * affiliation to him.
 */
export const SHILAJIT_DAS: PublicEntity = {
  id: "https://www.linkedin.com/in/shilajit-das-66978b228/#person",
  type: "Person",
  name: "Dr. Shilajit Das",
  description:
    "Dr. Shilajit Das researches degradation of lithium-ion batteries — battery ageing, battery health, and battery life and reliability — at the National Institute of Technology Karnataka, Surathkal.",
  canonicalUrl: `${SITE_URL}/internships/evAutoRickshaw#about-researchers`,
  sameAs: ["https://www.linkedin.com/in/shilajit-das-66978b228/"],
  knowsAbout: [
    "Lithium-ion battery degradation",
    "Battery ageing",
    "Battery health",
    "Battery life and reliability",
    "Battery research",
  ],
};

/**
 * Kalmadi Saisiddi — Cybersecurity Researcher · EV.ENGINEER™. The role is as
 * EV.ENGINEER updated it on 2026-12-03 (previously Cybersecurity Intern, as on
 * the EV Society candidate record). The SIM-006 Detection Rule Simulator work is
 * sourced from that candidate record and webinar listing (evsociety.org,
 * battery-safety-systems / kalmadisaisiddi) and the public GitHub repository. The person's own profile on this site is the card on
 * /internships/cybersecurity-engineers, so `canonicalUrl` points there.
 */
export const KALMADI_SAISIDDI: PublicEntity = {
  id: "https://www.linkedin.com/in/saisiddi-kalmadi-172672382/#person",
  type: "Person",
  name: "Kalmadi Saisiddi",
  description:
    "Kalmadi Saisiddi contributes to the Battery Cybersecurity Platform at EV.ENGINEER as a cybersecurity researcher, building SIM-006, the Detection Rule Simulator: it checks a battery event — telemetry, identity, firmware or cyber — against eight detection rules and returns PASS, WARN or HARD_FAIL.",
  canonicalUrl: `${SITE_URL}/internships/cybersecurity-engineers#kalmadi-saisiddi`,
  sameAs: [
    "https://www.linkedin.com/in/saisiddi-kalmadi-172672382/",
    "https://github.com/saisiddi",
    "https://www.evsociety.org/projects/battery-safety-systems/candidates/kalmadisaisiddi",
  ],
  knowsAbout: ["Battery cybersecurity", "Detection engineering", "Ethical hacking"],
  affiliations: [EV_ENGINEER.canonicalUrl],
};

/**
 * Grandhi Pranay — Cybersecurity Researcher · EV.ENGINEER™. Role, work and
 * focus areas are from the profile EV.ENGINEER supplied on 2026-11-25; SIM-005's
 * name ("Cyber Attack Simulator") is from the EV Society platform listings.
 * (His EV Society candidate record lists him under Model Rocketry, a separate
 * track.) The person's own profile on this site is the card on
 * /internships/cybersecurity-engineers, so `canonicalUrl` points there.
 */
export const GRANDHI_PRANAY: PublicEntity = {
  id: "https://www.linkedin.com/in/pranay-grandhi-88b431329/#person",
  type: "Person",
  name: "Grandhi Pranay",
  description:
    "Grandhi Pranay contributes to the cybersecurity research and development track at EV.ENGINEER, working on SIM-005, the Cyber Attack Simulator: threat identification, vulnerability assessment, security monitoring and simulation-based investigation.",
  canonicalUrl: `${SITE_URL}/internships/cybersecurity-engineers#grandhi-pranay`,
  sameAs: [
    "https://www.linkedin.com/in/pranay-grandhi-88b431329/",
    "https://github.com/pranaygrandhi",
    "https://www.evsociety.org/projects/micro-nano-satellites-light-rockets/candidates/pranaygrandhi",
  ],
  knowsAbout: [
    "Cybersecurity research",
    "Threat detection and analysis",
    "Vulnerability assessment",
    "Security monitoring and incident investigation",
    "AI-driven SOC analysis",
  ],
  affiliations: [EV_ENGINEER.canonicalUrl],
};

/**
 * The internship programme hub at /internships. Modelled as a "Program" in
 * this registry (a descriptive, non-schema.org-specific category); the
 * corresponding JSON-LD uses CollectionPage + ItemList (see
 * src/lib/structured-data/entities.ts) rather than
 * EducationalOccupationalProgram or JobPosting, since not every visible
 * card on /internships carries the verified duration/fee/eligibility fields
 * those types would require.
 */
export const INTERNSHIP_PROGRAM: PublicEntity = {
  id: `${SITE_URL}/internships#internship-program`,
  type: "Program",
  name: "EV.ENGINEER Internships & Student Projects",
  description:
    "A collection of engineering internships and student project tracks in EV battery systems, BMS, cybersecurity, autonomous systems, aerospace, space engineering and model rocketry, offered through the EV.ENGINEER platform.",
  canonicalUrl: `${SITE_URL}/internships`,
};

/**
 * The public business contact point, exactly as printed on /contact. Do
 * not add fields here that are not visibly printed on that page.
 */
export const PUBLIC_CONTACT = {
  id: `${SITE_URL}/contact#contact`,
  organizationName: ITELEMATICS.name,
  email: ITELEMATICS.publicEmail as string,
  telephone: ITELEMATICS.publicTelephone as string,
  location: ITELEMATICS.publicLocation as string,
  canonicalUrl: `${SITE_URL}/contact`,
};
