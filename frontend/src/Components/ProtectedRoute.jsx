import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import Swal from "sweetalert2";
import { useAuth } from "../Context/AuthContext";

export default function ProtectedRoute({ children }) {
  const { user }   = useAuth();
  const navigate   = useNavigate();
  const [shown, setShown] = useState(false);

  useEffect(() => {
    if (!user && !shown) {
      setShown(true);
      Swal.fire({
        title: "Login Required",
        text:  "You must log in first ✨",
        icon:  "warning",
        confirmButtonColor: "#b36bff",
        background: "#1a1a1a",
        color: "#fff",
        confirmButtonText: "Go to Login",
      }).then(() => navigate("/login"));
    }
  }, [user, shown, navigate]);

  if (!user) return null;
  return children;
}
