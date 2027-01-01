import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ChangePasswordForm } from "@/components/auth/ChangePasswordForm";

const { updateUser } = vi.hoisted(() => ({ updateUser: vi.fn() }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: { auth: { updateUser } } }));

function show() {
  render(<QueryClientProvider client={new QueryClient({ defaultOptions: { mutations: { retry: false } } })}><MemoryRouter><ChangePasswordForm /></MemoryRouter></QueryClientProvider>);
  fireEvent.click(screen.getByRole("button", { name: "Change Password" }));
}

function fill(current = "old-secret", next = "new-secret", confirm = next) {
  fireEvent.change(screen.getByLabelText("Current password", { exact: true }), { target: { value: current } });
  fireEvent.change(screen.getByLabelText("New password", { exact: true }), { target: { value: next } });
  fireEvent.change(screen.getByLabelText("Confirm new password", { exact: true }), { target: { value: confirm } });
  fireEvent.submit(screen.getByRole("form", { name: "Change account password" }));
}

describe("Account password change", () => {
  beforeEach(() => { updateUser.mockReset(); updateUser.mockResolvedValue({ error: null }); });
  afterEach(cleanup);

  it("requires the current password without sending an update", () => {
    show(); fill("");
    expect(screen.getByRole("alert")).toHaveTextContent("Enter your current password");
    expect(updateUser).not.toHaveBeenCalled();
  });

  it("rejects a short new password without sending an update", () => {
    show(); fill("old-secret", "short");
    expect(screen.getByRole("alert")).toHaveTextContent("at least 6 characters");
    expect(updateUser).not.toHaveBeenCalled();
  });

  it("rejects confirmation mismatch without sending an update", () => {
    show(); fill("old-secret", "new-secret", "different");
    expect(screen.getByRole("alert")).toHaveTextContent("New passwords do not match");
    expect(updateUser).not.toHaveBeenCalled();
  });

  it("rejects reusing the current password", () => {
    show(); fill("old-secret", "old-secret");
    expect(screen.getByRole("alert")).toHaveTextContent("Choose a different password");
    expect(updateUser).not.toHaveBeenCalled();
  });

  it("sends both passwords to Cloud Auth and clears all fields only on success", async () => {
    show(); fill();
    await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent("Password changed successfully"));
    expect(updateUser).toHaveBeenCalledExactlyOnceWith({ password: "new-secret", current_password: "old-secret" });
    fireEvent.click(screen.getByRole("button", { name: "Change Password" }));
    expect(screen.getByLabelText("Current password", { exact: true })).toHaveValue("");
    expect(screen.getByLabelText("New password", { exact: true })).toHaveValue("");
    expect(screen.getByLabelText("Confirm new password", { exact: true })).toHaveValue("");
  });

  it("shows failed verification and allows a retry without false success", async () => {
    updateUser.mockResolvedValueOnce({ error: { code: "invalid_credentials", message: "private provider detail" } });
    show(); fill();
    await waitFor(() => expect(screen.getByRole("alert")).toHaveTextContent("current password is incorrect"));
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
    expect(screen.queryByText("private provider detail")).not.toBeInTheDocument();
    fill("correct-secret");
    await waitFor(() => expect(screen.getByRole("status")).toBeInTheDocument());
  });

  it("prevents duplicate updates while a request is pending", async () => {
    let finish: (value: { error: null }) => void;
    updateUser.mockImplementation(() => new Promise(resolve => { finish = resolve; }));
    show(); fill();
    await waitFor(() => expect(screen.getByRole("button", { name: "Updating password…" })).toBeDisabled());
    fireEvent.submit(screen.getByRole("form", { name: "Change account password" }));
    expect(updateUser).toHaveBeenCalledTimes(1);
    finish!({ error: null });
    await waitFor(() => expect(screen.getByRole("status")).toBeInTheDocument());
  });

  it("clears sensitive fields when cancelled", () => {
    show();
    fireEvent.change(screen.getByLabelText("Current password", { exact: true }), { target: { value: "old-secret" } });
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
    fireEvent.click(screen.getByRole("button", { name: "Change Password" }));
    expect(screen.getByLabelText("Current password", { exact: true })).toHaveValue("");
  });
});