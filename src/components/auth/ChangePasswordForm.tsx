import { useState, type FormEvent } from "react";
import { useMutation } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

function passwordError(code?: string) {
  switch (code) {
    case "invalid_credentials":
    case "current_password_invalid":
    case "invalid_current_password":
      return "Your current password is incorrect. Please try again.";
    case "current_password_required":
      return "Enter your current password to continue.";
    case "same_password":
      return "Choose a different password from your current password.";
    case "weak_password":
      return "Choose a stronger password. Use a longer combination of letters, numbers and symbols.";
    case "session_not_found":
    case "refresh_token_not_found":
    case "bad_jwt":
      return "Your session has expired. Sign in again before changing your password.";
    case "reauthentication_needed":
      return "Please sign in again, then retry changing your password.";
    case "over_request_rate_limit":
      return "Too many attempts. Please wait a moment before trying again.";
    default:
      return "Unable to change your password. Check your current password and connection, then try again.";
  }
}

export function ChangePasswordForm() {
  const [open, setOpen] = useState(false);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const clearFields = () => {
    setCurrentPassword("");
    setNewPassword("");
    setConfirmation("");
  };
  const changePassword = useMutation({
    mutationFn: async () => {
      const { error: updateError } = await supabase.auth.updateUser({
        password: newPassword,
        current_password: currentPassword,
      });
      if (updateError) throw updateError;
    },
    onSuccess: () => {
      clearFields();
      setError("");
      setSuccess(true);
      setOpen(false);
    },
    onError: (failure: { code?: string }) => {
      setSuccess(false);
      setError(passwordError(failure.code));
    },
  });

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (changePassword.isPending) return;
    setSuccess(false);
    if (!currentPassword) return setError("Enter your current password to continue.");
    if (newPassword.length < 6) return setError("Your new password must contain at least 6 characters.");
    if (newPassword !== confirmation) return setError("New passwords do not match.");
    if (newPassword === currentPassword) return setError("Choose a different password from your current password.");
    setError("");
    changePassword.mutate();
  };

  return (
    <div>
      {success && <p role="status" className="mb-3 text-sm text-success">Password changed successfully. Use your new password the next time you sign in.</p>}
      {!open ? (
        <Button variant="outline" size="sm" onClick={() => { setSuccess(false); setOpen(true); }}>Change Password</Button>
      ) : (
        <form onSubmit={submit} className="space-y-4" aria-label="Change account password">
          <fieldset disabled={changePassword.isPending} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="account-current-password">Current password</Label>
              <Input id="account-current-password" type="password" autoComplete="current-password" value={currentPassword} onChange={e => setCurrentPassword(e.target.value)} required />
            </div>
            <div className="space-y-2">
              <Label htmlFor="account-new-password">New password</Label>
              <Input id="account-new-password" type="password" autoComplete="new-password" aria-describedby="account-password-help" minLength={6} value={newPassword} onChange={e => setNewPassword(e.target.value)} required />
              <p id="account-password-help" className="text-xs text-muted-foreground">At least 6 characters. A long, unique password is recommended.</p>
            </div>
            <div className="space-y-2">
              <Label htmlFor="account-confirm-password">Confirm new password</Label>
              <Input id="account-confirm-password" type="password" autoComplete="new-password" minLength={6} value={confirmation} onChange={e => setConfirmation(e.target.value)} required />
            </div>
          </fieldset>
          {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
          <div className="flex flex-wrap gap-2">
            <Button type="submit" disabled={changePassword.isPending}>{changePassword.isPending ? "Updating password…" : "Update Password"}</Button>
            <Button type="button" variant="outline" disabled={changePassword.isPending} onClick={() => { clearFields(); setError(""); setOpen(false); }}>Cancel</Button>
          </div>
          <p className="text-xs text-muted-foreground">Forgot your password or signed up with Google? <Link className="underline text-primary" to="/auth">Open sign-in and choose Forgot password</Link> to set a password by email.</p>
        </form>
      )}
    </div>
  );
}