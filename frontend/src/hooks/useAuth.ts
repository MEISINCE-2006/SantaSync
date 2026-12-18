import { useContext } from "react";
import { AuthContext } from "../context/AuthContext";
export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) throw Error("AuthProvider is required");
  return value;
}
