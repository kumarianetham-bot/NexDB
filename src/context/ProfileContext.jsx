import { createContext, useContext, useState } from "react";

// Shared profile state (name, email, bio, avatar) so the photo you upload in Settings shows
// up anywhere else in the app that displays "you" (e.g. the Topbar avatar), not just there.
const ProfileContext = createContext(null);

const STORAGE_KEY = "nexdb_profile";

const defaultProfile = {
  name: "Nova Reyes",
  email: "nova@nexdb.dev",
  bio: "",
  avatar: null, // data URL once uploaded
};

function readProfile() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? { ...defaultProfile, ...JSON.parse(raw) } : defaultProfile;
  } catch {
    return defaultProfile;
  }
}

export function ProfileProvider({ children }) {
  const [profile, setProfileState] = useState(() => readProfile());

  const updateProfile = (patch) => {
    setProfileState((prev) => {
      const next = { ...prev, ...patch };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      return next;
    });
  };

  const initials = (profile.name || "NX")
    .split(" ")
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <ProfileContext.Provider value={{ profile, updateProfile, initials }}>
      {children}
    </ProfileContext.Provider>
  );
}

export function useProfile() {
  const ctx = useContext(ProfileContext);
  if (!ctx) throw new Error("useProfile must be used within ProfileProvider");
  return ctx;
}