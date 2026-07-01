import { useAuth } from "../context/AuthContext";
import ResidentComplaints from "./ResidentComplaints";
import AdminComplaints from "./AdminComplaints";

export default function Complaints() {
  const { user } = useAuth();
  return user.role === "admin" ? <AdminComplaints /> : <ResidentComplaints />;
}
