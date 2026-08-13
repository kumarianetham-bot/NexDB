import { createContext, useContext, useState } from "react";
import { useAuth } from "./AuthContext";
import { updateProfile as apiUpdateProfile, uploadAvatar as apiUploadAvatar } from "../api/users";

// Profile is now just a view over AuthContext's `account` (the real server user), plus
// the calls needed to change it. No more localStorage — refresh the page and this comes
// straight from /auth/me again, so it's always what the server actually has.
const ProfileContext = createContext(null);

export function ProfileProvider({ children }) {
  const { account, setAccountData } = useAuth();
  const [isSaving, setIsSaving] = useState(false);
  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false);
  const [error, setError] = useState(null);

  const profile = {
    name: account?.full_name ?? "",
    email: account?.email ?? "",
    bio: account?.bio ?? "",
    avatar: account?.avatar_url || null,
  };

  // Saves full_name/bio. Throws on failure so the caller can show its own error UI
  // instead of this swallowing it silently.
  const saveProfile = async ({ name, bio }) => {
    setIsSaving(true);
    setError(null);
    try {
      const updated = await apiUpdateProfile({ fullName: name, bio });
      setAccountData(updated);
      return updated;
    } catch (err) {
      setError(err.message);
      throw err;
    } finally {
      setIsSaving(false);
    }
  };

  const uploadAvatar = async (file) => {
    setIsUploadingAvatar(true);
    setError(null);
    try {
      const { avatar_url } = await apiUploadAvatar(file);
      setAccountData({ avatar_url });
      return avatar_url;
    } catch (err) {
      setError(err.message);
      throw err;
    } finally {
      setIsUploadingAvatar(false);
    }
  };

  const initials = (profile.name || account?.username || "NX")
    .split(" ")
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <ProfileContext.Provider
      value={{ profile, saveProfile, uploadAvatar, isSaving, isUploadingAvatar, error, initials }}
    >
      {children}
    </ProfileContext.Provider>
  );
}

export function useProfile() {
  const ctx = useContext(ProfileContext);
  if (!ctx) throw new Error("useProfile must be used within ProfileProvider");
  return ctx;
}