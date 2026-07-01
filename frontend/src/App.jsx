import { Navigate, Route, Routes } from "react-router-dom";
import { useAuth } from "./context/AuthContext";
import Layout from "./components/Layout";
import ProtectedRoute from "./components/ProtectedRoute";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Complaints from "./pages/Complaints";
import NoticeBoard from "./pages/NoticeBoard";

export default function App() {
  const { user } = useAuth();

  return (
    <Layout>
      <Routes>
        <Route path="/login" element={user ? <Navigate to="/complaints" /> : <Login />} />
        <Route path="/register" element={user ? <Navigate to="/complaints" /> : <Register />} />
        <Route
          path="/complaints"
          element={
            <ProtectedRoute>
              <Complaints />
            </ProtectedRoute>
          }
        />
        <Route
          path="/notices"
          element={
            <ProtectedRoute>
              <NoticeBoard />
            </ProtectedRoute>
          }
        />
        <Route path="*" element={<Navigate to={user ? "/complaints" : "/login"} />} />
      </Routes>
    </Layout>
  );
}
