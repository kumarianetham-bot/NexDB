import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function RequireAuth({ children }) {
  const { isAuthenticated } = useAuth();
  const location = useLocation();

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
    const handleSubmit = async (e) => {
  e.preventDefault();
  try {
    await login({ email, password });
    navigate("/workspace");
  } catch (err) {
    setError("Invalid email or password.");
  }
};
  }
  return children;
}