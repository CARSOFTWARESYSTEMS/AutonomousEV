import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import AntarikshHero, { SECTION_ID, shareUrl } from "./AntarikshHero";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn() }),
}));

const nav = navigator as unknown as Record<string, unknown>;

describe("Share (human spaceflight lab section)", () => {
  const scrollIntoView = vi.fn();
  beforeEach(() => {
    window.history.replaceState(null, "", "/space?twin-debug=1#somewhere");
    scrollIntoView.mockClear();
    Element.prototype.scrollIntoView = scrollIntoView;
  });
  afterEach(() => {
    delete nav.share;
    delete nav.canShare;
    vi.restoreAllMocks();
  });

  it("links to this page's section, opened full screen, without other query parameters", () => {
    expect(shareUrl("https://aerospace.ev.engineer/space?utm=x#home")).toBe("https://aerospace.ev.engineer/space?view=fullscreen#human-spaceflight-lab");
    expect(SECTION_ID).toBe("human-spaceflight-lab");
  });

  it("copies the full-screen link where there is no share sheet, and says so", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });
    render(<AntarikshHero />);
    await userEvent.click(screen.getByRole("button", { name: /share this section/i }));
    expect(writeText).toHaveBeenCalledWith(`${window.location.origin}/space?view=fullscreen#human-spaceflight-lab`);
    expect(await screen.findByRole("status", { name: "" })).toHaveTextContent("Link copied");
  });

  it("falls back to a selection copy, then to a prompt with the link, when the Clipboard API is refused", async () => {
    Object.defineProperty(navigator, "clipboard", { value: { writeText: vi.fn().mockRejectedValue(new Error("denied")) }, configurable: true });
    const exec = vi.fn().mockReturnValue(true);
    Object.defineProperty(document, "execCommand", { value: exec, configurable: true });
    render(<AntarikshHero />);
    await userEvent.click(screen.getByRole("button", { name: /share this section/i }));
    expect(exec).toHaveBeenCalledWith("copy");
    expect(await screen.findByRole("status", { name: "" })).toHaveTextContent("Link copied");
    exec.mockReturnValue(false);
    const prompt = vi.spyOn(window, "prompt").mockReturnValue(null);
    await userEvent.click(screen.getByRole("button", { name: /share this section/i }));
    expect(prompt).toHaveBeenCalledWith("Copy this link", `${window.location.origin}/space?view=fullscreen#human-spaceflight-lab`);
  });

  it("hands the link to the system share sheet where there is one", async () => {
    const share = vi.fn().mockResolvedValue(undefined);
    nav.share = share;
    render(<AntarikshHero />);
    await userEvent.click(screen.getByRole("button", { name: /share this section/i }));
    expect(share).toHaveBeenCalledWith(expect.objectContaining({ title: "Human Spaceflight Engineering & Digital Twin Research Lab", url: `${window.location.origin}/space?view=fullscreen#human-spaceflight-lab` }));
  });

  it("opens the section in its full-screen presentation from a shared link, and drops the query on exit", async () => {
    window.history.replaceState(null, "", "/space?view=fullscreen#human-spaceflight-lab");
    const { container } = render(<AntarikshHero />);
    const section = container.querySelector(`#${SECTION_ID}`)!;
    await waitFor(() => expect(section).toHaveAttribute("data-present"));
    await act(async () => {
      await userEvent.click(screen.getByRole("button", { name: "Exit full screen" }));
    });
    await waitFor(() => expect(section).not.toHaveAttribute("data-present"));
    expect(window.location.search).toBe("");
    expect(window.location.hash).toBe(`#${SECTION_ID}`);
    await waitFor(() => expect(scrollIntoView).toHaveBeenCalled());
    expect(scrollIntoView.mock.contexts.at(-1)).toBe(section);
  });
});
