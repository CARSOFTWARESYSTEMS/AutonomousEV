import { existsSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import WorkshopGalleryPage from "./page";

const TITLE = "FACTORY VISIT & CUSTOMER INTERACTION";
const altFor = (n: number) => `Factory Visit & Customer Interaction — Aerospace MSME — 07 October 2026 — Photo ${n}`;
const fileFor = (n: number) => `/factory_visit/fai_factory_visit_${n - 1}.jpeg`;
const NUMBERS = [1, 2, 3, 4, 5, 6, 7, 8, 9];

function factoryVisit() {
  return within(screen.getByRole("region", { name: TITLE }));
}

describe("/workshop-gallery — Factory Visit & Customer Interaction", () => {
  it("sits directly after Gallery and directly before EV Society - Workshops", () => {
    render(<WorkshopGalleryPage />);
    const headings = screen.getAllByRole("heading", { level: 2 }).map((h) => h.textContent);
    const at = headings.indexOf(TITLE);
    expect(headings[at - 1]).toBe("Gallery");
    expect(headings[at + 1]).toBe("EV Society - Workshops");
  });

  it("leaves the other sections in their original order", () => {
    render(<WorkshopGalleryPage />);
    const headings = screen.getAllByRole("heading", { level: 2 }).map((h) => h.textContent);
    expect(headings.filter((h) => h !== TITLE)).toEqual([
      "Certificate distribution",
      "Intern's Initiatives",
      "External Events",
      "Gallery",
      "EV Society - Workshops",
      "External Workshops",
      "New Initiatives",
      "Want to Join Our Next Workshop?",
    ]);
  });

  it("shows the title, then the date, then the description, then the photos", () => {
    render(<WorkshopGalleryPage />);
    const section = factoryVisit();
    const order = [
      section.getByRole("heading", { level: 2, name: TITLE }),
      section.getByText("07 OCT 2026"),
      section.getByText("Aerospace MSME"),
      section.getByRole("img", { name: altFor(1) }),
    ];
    for (let i = 1; i < order.length; i++) {
      expect(order[i - 1].compareDocumentPosition(order[i]) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    }
    expect(section.getByText("07 OCT 2026")).toHaveAttribute("datetime", "2026-10-07");
  });

  it("shows all nine photos, in order, each with its alt text and an existing file", () => {
    render(<WorkshopGalleryPage />);
    const images = factoryVisit().getAllByRole("img");
    expect(images.map((img) => img.getAttribute("alt"))).toEqual(NUMBERS.map(altFor));
    images.forEach((img, i) => {
      const file = fileFor(i + 1);
      expect(decodeURIComponent(img.getAttribute("src") ?? "")).toContain(file);
      expect(existsSync(path.join(process.cwd(), "public", file))).toBe(true);
      expect(img).toHaveAttribute("loading", "lazy");
      expect(img.getAttribute("sizes")).toBeTruthy();
    });
  });

  it("makes every photo a button that opens the viewer", () => {
    render(<WorkshopGalleryPage />);
    const buttons = factoryVisit().getAllByRole("button");
    expect(buttons.map((b) => b.getAttribute("aria-label"))).toEqual(NUMBERS.map(altFor));
    buttons.forEach((b) => expect(b).toHaveAttribute("aria-haspopup", "dialog"));
  });

  it("opens the selected photo in the viewer", async () => {
    const user = userEvent.setup();
    render(<WorkshopGalleryPage />);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

    await user.click(factoryVisit().getByRole("button", { name: altFor(3) }));

    const dialog = within(screen.getByRole("dialog"));
    expect(dialog.getByText("Photo 3 of 9")).toBeInTheDocument();
    const shown = dialog.getByRole("img", { name: altFor(3) });
    expect(decodeURIComponent(shown.getAttribute("src") ?? "")).toContain(fileFor(3));
    expect(dialog.getByRole("button", { name: "Close photo viewer" })).toHaveFocus();
  });

  it("steps with the Previous and Next buttons and wraps at both ends", async () => {
    const user = userEvent.setup();
    render(<WorkshopGalleryPage />);
    await user.click(factoryVisit().getByRole("button", { name: altFor(1) }));
    const dialog = within(screen.getByRole("dialog"));

    await user.click(dialog.getByRole("button", { name: "Next photo" }));
    expect(dialog.getByText("Photo 2 of 9")).toBeInTheDocument();
    expect(dialog.getByRole("img", { name: altFor(2) })).toBeInTheDocument();

    await user.click(dialog.getByRole("button", { name: "Previous photo" }));
    await user.click(dialog.getByRole("button", { name: "Previous photo" }));
    expect(dialog.getByText("Photo 9 of 9")).toBeInTheDocument();
    expect(dialog.getByRole("img", { name: altFor(9) })).toBeInTheDocument();

    await user.click(dialog.getByRole("button", { name: "Next photo" }));
    expect(dialog.getByText("Photo 1 of 9")).toBeInTheDocument();
  });

  it("steps with the arrow keys", async () => {
    const user = userEvent.setup();
    render(<WorkshopGalleryPage />);
    await user.click(factoryVisit().getByRole("button", { name: altFor(4) }));
    const dialog = within(screen.getByRole("dialog"));

    await user.keyboard("{ArrowRight}{ArrowRight}");
    expect(dialog.getByText("Photo 6 of 9")).toBeInTheDocument();
    await user.keyboard("{ArrowLeft}");
    expect(dialog.getByText("Photo 5 of 9")).toBeInTheDocument();
  });

  it("closes on Escape and returns focus to the photo that opened it", async () => {
    const user = userEvent.setup();
    render(<WorkshopGalleryPage />);
    const opener = factoryVisit().getByRole("button", { name: altFor(5) });
    await user.click(opener);
    expect(document.body.style.overflow).toBe("hidden");

    await user.keyboard("{Escape}");

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(opener).toHaveFocus();
    expect(document.body.style.overflow).toBe("");
  });

  it("closes from the Close button", async () => {
    const user = userEvent.setup();
    render(<WorkshopGalleryPage />);
    await user.click(factoryVisit().getByRole("button", { name: altFor(2) }));

    await user.click(screen.getByRole("button", { name: "Close photo viewer" }));

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("shows the photo count beside the date", () => {
    render(<WorkshopGalleryPage />);
    expect(factoryVisit().getByText("9 photos")).toBeInTheDocument();
  });

  it("shows the original file in the viewer, not a resized copy", async () => {
    const user = userEvent.setup();
    render(<WorkshopGalleryPage />);
    await user.click(factoryVisit().getByRole("button", { name: altFor(2) }));

    const shown = within(screen.getByRole("dialog")).getByRole("img", { name: altFor(2) });
    expect(shown).toHaveAttribute("src", fileFor(2));
    expect(shown).not.toHaveAttribute("srcset");
  });

  it("jumps to any photo from the thumbnail strip and marks the current one", async () => {
    const user = userEvent.setup();
    render(<WorkshopGalleryPage />);
    await user.click(factoryVisit().getByRole("button", { name: altFor(2) }));
    const dialog = within(screen.getByRole("dialog"));
    const strip = within(dialog.getByRole("list", { name: "All photos" }));

    const thumbs = strip.getAllByRole("button");
    expect(thumbs.map((b) => b.getAttribute("aria-label"))).toEqual(NUMBERS.map((n) => `Show photo ${n}`));
    expect(strip.getByRole("button", { name: "Show photo 2" })).toHaveAttribute("aria-current", "true");

    await user.click(strip.getByRole("button", { name: "Show photo 7" }));

    expect(dialog.getByText("Photo 7 of 9")).toBeInTheDocument();
    expect(dialog.getByRole("img", { name: altFor(7) })).toHaveAttribute("src", fileFor(7));
    expect(strip.getByRole("button", { name: "Show photo 7" })).toHaveAttribute("aria-current", "true");
    expect(strip.getByRole("button", { name: "Show photo 2" })).not.toHaveAttribute("aria-current");
  });

  it("keeps Tab inside the viewer", async () => {
    const user = userEvent.setup();
    render(<WorkshopGalleryPage />);
    await user.click(factoryVisit().getByRole("button", { name: altFor(2) }));
    const dialog = screen.getByRole("dialog");

    for (let i = 0; i < 6; i++) {
      await user.tab();
      expect(dialog).toContainElement(document.activeElement as HTMLElement);
    }
    await user.tab({ shift: true });
    expect(dialog).toContainElement(document.activeElement as HTMLElement);
  });
});

describe("/workshop-gallery — header CTAs", () => {
  it("links IN-SPACe to the 2026 model rocketry & CanSat gallery in a new tab, after EV Society", () => {
    render(<WorkshopGalleryPage />);
    const link = screen.getByRole("link", { name: "IN-SPACe" });
    expect(link).toHaveAttribute(
      "href",
      "https://www.evsociety.org/programs/inspace-model-rocketry-cansat/2026/gallery",
    );
    expect(link).toHaveAttribute("target", "_blank");
    expect(link).toHaveAttribute("rel", "noopener noreferrer");
    expect(screen.getByRole("link", { name: "EV Society" }).nextElementSibling).toBe(link);
  });
});

describe("/workshop-gallery — other sections", () => {
  const WEBINAR = "Mar 2026 EV Webinar";

  function certificates() {
    return within(screen.getByRole("region", { name: "Certificate distribution" }));
  }

  it("shows every photo as a resized copy, loaded only when scrolled to", () => {
    render(<WorkshopGalleryPage />);
    const regions = screen.getAllByRole("region").filter((r) => !within(r).queryByText(TITLE));
    const images = regions.flatMap((r) => within(r).getAllByRole("img"));
    expect(images).toHaveLength(69);
    images.forEach((img) => {
      expect(img.getAttribute("src")).toMatch(/^\/_next\/image\?url=/);
      expect(img).toHaveAttribute("srcset");
      expect(img).toHaveAttribute("loading", "lazy");
      expect(img.getAttribute("sizes")).toBeTruthy();
    });
  });

  it("makes each card a button named by its label and described by its date and details", () => {
    render(<WorkshopGalleryPage />);
    const card = certificates().getByRole("button", { name: WEBINAR });
    expect(card).toHaveAttribute("aria-haspopup", "dialog");
    expect(card).toHaveAccessibleDescription(expect.stringContaining("11 March 2026"));
    expect(card).toHaveAccessibleDescription(expect.stringContaining("Shilajit Das, EV Battery, NITK Surathkal, Mangalore"));
  });

  it("opens the photo in the shared viewer with its own caption, steps, and returns focus on close", async () => {
    const user = userEvent.setup();
    render(<WorkshopGalleryPage />);
    const card = certificates().getByRole("button", { name: WEBINAR });

    await user.click(card);

    const dialog = within(screen.getByRole("dialog", { name: "Certificate distribution — photo viewer" }));
    expect(dialog.getByText("Photo 1 of 11")).toBeInTheDocument();
    expect(dialog.getByText(WEBINAR)).toBeInTheDocument();
    expect(dialog.getByText("11 March 2026 · Shilajit Das, EV Battery, NITK Surathkal, Mangalore")).toBeInTheDocument();
    const shown = dialog.getByRole("img", { name: WEBINAR });
    expect(decodeURIComponent(shown.getAttribute("src") ?? "")).toContain("/workshops/evsociety2026_webinar3.jpeg");
    expect(within(dialog.getByRole("list", { name: "All photos" })).getAllByRole("button")).toHaveLength(11);

    await user.click(dialog.getByRole("button", { name: "Next photo" }));
    expect(dialog.getByText("Photo 2 of 11")).toBeInTheDocument();
    expect(dialog.getByText("25 February 2026 · Shreelakshmi Hegde, AI ML, Canara Engineering College, Mangalore")).toBeInTheDocument();

    await user.click(dialog.getByRole("button", { name: "Close photo viewer" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(card).toHaveFocus();
  });

  it("leaves the date out of the caption when the data has only a year", async () => {
    const user = userEvent.setup();
    render(<WorkshopGalleryPage />);
    const gallery = within(screen.getByRole("region", { name: "Gallery" }));

    await user.click(gallery.getByRole("button", { name: "Rajiv Talreja PACE Program" }));

    const dialog = within(screen.getByRole("dialog"));
    expect(dialog.getByText("EV ENGINEER - 2026")).toBeInTheDocument();
  });

  it("does not turn a bare year into 1 January", () => {
    render(<WorkshopGalleryPage />);
    const gallery = within(screen.getByRole("region", { name: "Gallery" }));
    const card = gallery.getByRole("button", { name: "Constituent College of VTU" });
    expect(card).toHaveAccessibleDescription("EV.ENGINEER");
    expect(screen.queryByText(/^1 January/)).not.toBeInTheDocument();
  });
});
