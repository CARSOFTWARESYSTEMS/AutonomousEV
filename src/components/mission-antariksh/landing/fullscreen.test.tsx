import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import AntarikshHero, { SECTION_ID } from "./AntarikshHero";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn() }),
}));

type Writable = Record<string, unknown>;

describe("Full screen (human spaceflight lab section)", () => {
  const originalMatchMedia = window.matchMedia;
  // window.screen (the browser's), not testing-library's screen.
  const originalOrientation = Object.getOwnPropertyDescriptor(window.screen, "orientation");
  beforeEach(() => {
    window.history.replaceState(null, "", "/space#human-spaceflight-lab");
    Element.prototype.scrollIntoView = vi.fn();
  });
  afterEach(() => {
    window.matchMedia = originalMatchMedia;
    delete (Element.prototype as unknown as Writable).requestFullscreen;
    if (originalOrientation) Object.defineProperty(window.screen, "orientation", originalOrientation);
    else delete (window.screen as unknown as Writable).orientation;
    vi.restoreAllMocks();
  });

  it("shows the GAMYAA mark and wordmark with the title only in full screen", async () => {
    render(<AntarikshHero />);
    expect(screen.queryByRole("img", { name: "GAMYAA" })).toBeNull();
    await act(async () => {
      await userEvent.click(screen.getByRole("button", { name: "Full screen" }));
    });
    expect(screen.getByRole("img", { name: "GAMYAA" })).toHaveAttribute("src", "/space/brand/gamyaa-wordmark-light.svg");
    expect(screen.getByRole("heading", { level: 2, name: "Human Spaceflight Engineering & Digital Twin Research Lab" })).toBeInTheDocument();
    await act(async () => {
      await userEvent.click(screen.getByRole("button", { name: "Exit full screen" }));
    });
    await waitFor(() => expect(screen.queryByRole("img", { name: "GAMYAA" })).toBeNull());
  });

  it("on a phone, turns the screen to landscape once native full screen starts, and lets go on exit", async () => {
    // A touch phone: every coarse-pointer query matches.
    window.matchMedia = ((query: string) => ({
      matches: query.includes("pointer: coarse"),
      media: query,
      onchange: null,
      addEventListener: () => {},
      removeEventListener: () => {},
      addListener: () => {},
      removeListener: () => {},
      dispatchEvent: () => false,
    })) as typeof window.matchMedia;
    const requestFullscreen = vi.fn().mockResolvedValue(undefined);
    (Element.prototype as unknown as Writable).requestFullscreen = requestFullscreen;
    const lock = vi.fn().mockResolvedValue(undefined);
    const unlock = vi.fn();
    Object.defineProperty(window.screen, "orientation", { value: { lock, unlock }, configurable: true });

    const { container } = render(<AntarikshHero />);
    await act(async () => {
      await userEvent.click(screen.getByRole("button", { name: "Full screen" }));
    });
    expect(container.querySelector(`#${SECTION_ID}`)).toHaveAttribute("data-present");
    expect(requestFullscreen).toHaveBeenCalled();
    await waitFor(() => expect(lock).toHaveBeenCalledWith("landscape"));
    await act(async () => {
      await userEvent.click(screen.getByRole("button", { name: "Exit full screen" }));
    });
    expect(unlock).toHaveBeenCalled();
  });

  it("does not lock the screen on a desktop", async () => {
    const requestFullscreen = vi.fn().mockResolvedValue(undefined);
    (Element.prototype as unknown as Writable).requestFullscreen = requestFullscreen;
    const lock = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(window.screen, "orientation", { value: { lock, unlock: vi.fn() }, configurable: true });
    render(<AntarikshHero />);
    await act(async () => {
      await userEvent.click(screen.getByRole("button", { name: "Full screen" }));
    });
    await waitFor(() => expect(requestFullscreen).toHaveBeenCalled());
    expect(lock).not.toHaveBeenCalled();
  });
});
