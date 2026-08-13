import { createContext, useContext, useState, useCallback } from "react";
import {
  listCollaborators,
  inviteCollaborator as apiInviteCollaborator,
  removeCollaborator as apiRemoveCollaborator,
} from "../api/debs";

// Real, per-Deb collaborators — backed by /debs/{id}/collaborators.
//
// Two things are different from the old mock version on purpose:
// 1. There's no "pending invite" concept on the backend. Inviting someone adds them
//    as a collaborator immediately (CollaboratorResponse), so there's no `pending`
//    list here anymore — don't fake one.
// 2. Collaborators are scoped to a single Deb, not global to the account. The page
//    using this context has to tell it which Deb it's looking at via setActiveDeb().
const CollaboratorsContext = createContext(null);

export function CollaboratorsProvider({ children }) {
  const [activeDebId, setActiveDebId] = useState(null);
  const [teammates, setTeammates] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);

  const refresh = useCallback(
    async (debId = activeDebId) => {
      if (!debId) return;
      setIsLoading(true);
      setError(null);
      try {
        const list = await listCollaborators(debId);
        setTeammates(list);
      } catch (err) {
        setError(err.message);
      } finally {
        setIsLoading(false);
      }
    },
    [activeDebId]
  );

  // Called by whichever page knows which Deb's team it's showing (route param, or a
  // fallback like "most recently updated Deb"). Re-fetches automatically.
  const setActiveDeb = useCallback(
    (debId) => {
      setActiveDebId(debId);
      setTeammates([]);
      if (debId) refresh(debId);
    },
    [refresh]
  );

  const inviteCollaborator = async (identifier, role) => {
    if (!activeDebId) throw new Error("No active Deb selected.");
    if (!identifier.trim()) return;
    setError(null);
    try {
      await apiInviteCollaborator(activeDebId, { identifier: identifier.trim(), role });
      await refresh();
    } catch (err) {
      setError(err.message);
      throw err;
    }
  };

  const removeTeammate = async (userId) => {
    if (!activeDebId) return;
    setError(null);
    try {
      await apiRemoveCollaborator(activeDebId, userId);
      setTeammates((tm) => tm.filter((m) => m.user_id !== userId));
    } catch (err) {
      setError(err.message);
      throw err;
    }
  };

  return (
    <CollaboratorsContext.Provider
      value={{
        activeDebId,
        setActiveDeb,
        teammates,
        isLoading,
        error,
        inviteCollaborator,
        removeTeammate,
        refresh,
      }}
    >
      {children}
    </CollaboratorsContext.Provider>
  );
}

export function useCollaborators() {
  const ctx = useContext(CollaboratorsContext);
  if (!ctx) throw new Error("useCollaborators must be used within CollaboratorsProvider");
  return ctx;
}