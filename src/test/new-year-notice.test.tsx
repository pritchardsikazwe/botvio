import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { MembersOnlyNotice } from "@/components/access/MembersOnlyNotice";

vi.mock("@/lib/mobile", () => ({ isStoreBuild: () => false }));

function show(path = "/") {
  render(<MemoryRouter initialEntries={[path]}><MembersOnlyNotice /></MemoryRouter>);
  act(() => { vi.advanceTimersByTime(800); });
}

describe("New Year homepage announcement", () => {
  beforeEach(() => { localStorage.clear(); vi.useFakeTimers(); });
  afterEach(() => { cleanup(); vi.useRealTimers(); });

  it("opens on the homepage, including homepage query links", () => {
    show("/?authRequired=1&next=%2Fsignals");
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Subscribe now" })).toHaveAttribute("href", "/choose-plan");
  });

  it("does not open on other pages", () => {
    show("/signals");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("does not reopen after dismissal", () => {
    show();
    fireEvent.click(screen.getByRole("button", { name: "Maybe later" }));
    cleanup();
    show();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });
});