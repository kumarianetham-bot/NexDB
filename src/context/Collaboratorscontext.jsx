import { createContext, useContext, useState } from "react";

const CollaboratorsContext = createContext(null);

const initialTeammates = [
  { name: "Alex Rivera", email: "alex@nexdb.dev", role: "Editor", status: "Editing User_Behavior_V4", online: true },
  { name: "Sarah Chen", email: "sarah@nexdb.dev", role: "Admin", status: "Offline · 3h ago", online: false },
  { name: "Marcus Thorne", email: "marcus@nexdb.dev", role: "Editor", status: "Debugging Ingestion_Pipe", online: true },
];

export function CollaboratorsProvider({ children }) {
  const [teammates, setTeammates] = useState(initialTeammates);
  const [pending, setPending] = useState([]);

  const inviteCollaborator = (email, role) => {
    if (!email.trim()) return;
    setPending((p) => [...p, { email: email.trim(), role }]);
  };

  const revokeInvite = (email) => setPending((p) => p.filter((i) => i.email !== email));

  const removeTeammate = (name) => setTeammates((tm) => tm.filter((m) => m.name !== name));

  return (
    <CollaboratorsContext.Provider value={{ teammates, pending, inviteCollaborator, revokeInvite, removeTeammate }}>
      {children}
    </CollaboratorsContext.Provider>
  );
}

export function useCollaborators() {
  const ctx = useContext(CollaboratorsContext);
  if (!ctx) throw new Error("useCollaborators must be used within CollaboratorsProvider");
  return ctx;
}