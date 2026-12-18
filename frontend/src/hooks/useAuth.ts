import { useContext } from "react";
import { Session } from "../ui";

export function useAuth() {
  return useContext(Session);
}
