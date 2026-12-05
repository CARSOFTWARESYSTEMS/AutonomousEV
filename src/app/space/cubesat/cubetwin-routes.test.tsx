import { render, screen } from "@testing-library/react";
import { describe, expect, test, vi } from "vitest";

vi.mock("next/font/google", () => ({
  Manrope: () => ({ variable: "--font-space-manrope" }),
  Inter: () => ({ variable: "--font-space-inter" }),
}));
import { routeAccessFor } from "@/config/premiumAuthRoutes";
import TutorialShowcase from "../components/showcase/TutorialShowcase";

describe("CubeTwin Keynote and tutorial integration", () => {
  test("Keynote and tutorial routes are public; /space/cubesat keeps its rule", () => {
    expect(routeAccessFor("/space/cubesat/keynote")).toBe("public");
    expect(routeAccessFor("/space/cubesat/tutorial")).toBe("public");
    expect(routeAccessFor("/space/cubesat/tutorial/orientation-energy-autonomy")).toBe("public");
    expect(routeAccessFor("/space/cubesat")).toBe("required-login");
    // The STELLR SPACE copy of a path is gated as the path it stands for.
    expect(routeAccessFor("/stellrspace-space/space/cubesat")).toBe("required-login");
  });
  test("the CubeTwin row keeps Explore CubeTwin, adds Keynote and the hosted platform, and shows no repository link", () => {
    render(<TutorialShowcase />);
    const explore = screen.getByRole("link", { name: "Explore CubeTwin" });
    expect(explore.getAttribute("href")).toBe("/space/cubesat");
    const keynote = screen.getByRole("link", { name: /^Keynote/ });
    expect(keynote.getAttribute("href")).toBe("/space/cubesat/keynote");
    expect(keynote.getAttribute("data-track-project")).toBe("cubetwin_keynote");
    // The hosted CubeTwin Platform sits beside the Keynote and opens in a new tab.
    const platform = screen.getByRole("link", { name: "Explore CubeTwin Platform (opens in a new tab)" });
    expect(platform.getAttribute("href")).toBe("https://cubetwin.ev.engineer/");
    expect(platform.getAttribute("target")).toBe("_blank");
    expect(platform.getAttribute("rel")).toBe("noopener noreferrer");
    expect(platform.getAttribute("data-track-project")).toBe("cubetwin_platform");
    expect(keynote.parentElement).toBe(platform.parentElement);
    expect(screen.queryByRole("link", { name: /Source Code/ })).toBeNull();
    expect(document.querySelector('a[href*="github.com"]')).toBeNull();
    // No other row gained secondary actions.
    expect(screen.getAllByRole("link", { name: /^Keynote/ })).toHaveLength(1);
  });
});
