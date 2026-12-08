import { describe, expect, it, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import { EOI, EOI_PDF } from "@/data/mission-antariksh/source";
import { FORBIDDEN_PUBLIC_NAMES } from "@/data/mission-antariksh/naming";

// The 3D workspace needs WebGL; this test is about the page's reference links.
vi.mock("@/components/mission-antariksh/lab/Workspace", () => ({ default: () => null }));
vi.mock("next/font/google", () => ({
  Manrope: () => ({ variable: "--font-space-manrope", style: { fontFamily: "Manrope" } }),
  Inter: () => ({ variable: "--font-space-inter", style: { fontFamily: "Inter" } }),
  JetBrains_Mono: () => ({ variable: "--font-mono", style: { fontFamily: "JetBrains Mono" } }),
}));
vi.mock("next/navigation", () => ({ usePathname: () => "/space/human-spaceflight", useRouter: () => ({ push: vi.fn() }), useSearchParams: () => new URLSearchParams() }));

const { default: HumanSpaceflightLab } = await import("./page");

describe("/space/human-spaceflight: the EoI reference", () => {
  it("links the EoI PDF from the lab bar and from About, in a new tab", () => {
    render(<HumanSpaceflightLab />);
    const links = screen.getAllByRole("link").filter((a) => a.getAttribute("href") === EOI_PDF.url);
    expect(links).toHaveLength(2);
    for (const a of links) {
      expect(a).toHaveAttribute("target", "_blank");
      expect(a).toHaveAttribute("rel", "noopener noreferrer");
      expect(a.textContent).toMatch(/opens in a new tab/);
    }
    expect(links[0]).toHaveTextContent(/^EoI reference \(PDF\)/);
    expect(links[1]).toHaveTextContent(/^Open the EoI/);
  });

  it("states what the document is, without naming the issuing agency", () => {
    render(<HumanSpaceflightLab />);
    const reference = screen.getByRole("complementary", { name: "Reference document" });
    expect(reference).toHaveTextContent(EOI.title);
    expect(reference).toHaveTextContent(`${EOI.reference} · dated ${EOI.date} · ${EOI.pages} pages · PDF, ${EOI_PDF.size}`);
    expect(within(reference).getByRole("link")).toHaveAttribute("href", EOI_PDF.url);
    // The address is a citation; the words on the page still follow the naming rule.
    expect(FORBIDDEN_PUBLIC_NAMES.test(reference.textContent ?? "")).toBe(false);
    expect(EOI_PDF.url).toMatch(/^https:\/\/www\.isro\.gov\.in\/.+\.pdf$/);
  });
});
