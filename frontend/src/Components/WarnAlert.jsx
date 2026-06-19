// import React, { useEffect } from "react";
import "../assets/WarnAlert.css";

// export default function AlertBox({ message, onClose }) {
//   useEffect(() => {
//     const timer = setTimeout(() => onClose(), 2000);
//     return () => clearTimeout(timer);
    
//   Swal.fire({
//     title: "Message Sent!",
//     text: "We’ll get back to you soon ✨",
//     icon: "success",
//     confirmButtonColor: "#d4af37",
//     background: "#1a1a1a",
//     color: "#f8f8f8",
//   });

//   }, []);

//   return (
//     <div className="alert-overlay">
//       <div className="alert-box">
//         <div className="alert-icon">✖</div>
//         <p>{message}</p>
//       </div>
//     </div>
//   );
// }


// import Swal from "sweetalert2";

//  const AlertBox= (title, text, icon = "warning") => {
//   return Swal.fire({
//     title,
//     text,
//     icon,
//     confirmButtonColor: "#b36bff",
//     background: "#1a1a1a",
//     color: "#fff",
//     customClass: {
//       popup: "my-custom-popup",
//       confirmButton: "my-confirm-btn",
//     },
//   });
// };
// export default AlertBox;
// import Swal from "sweetalert2";

// const AlertBox = (title, text, icon = "warning", onConfirm) => {
//   return Swal.fire({
//     title,
//     text,
//     icon,
//     confirmButtonColor: "#b36bff",
//     background: "#1a1a1a",
//     color: "#fff",
//     confirmButtonText: "Go to Login",
//     customClass: {
//       popup: "my-custom-popup",
//       confirmButton: "my-confirm-btn",
//     },
//   }).then(() => {
//     if (onConfirm) onConfirm();
//   });

//  const handleAlertButtonClick = () => {
//     AlertBox(
//       "تنبيه!",
//       "سيتم تحويلك لتسجيل الدخول.",
//       "warning",
//       () => navigate("/login") 
//     );
//   };

//   return (
//     <div>
//       <button onClick={handleAlertButtonClick}>
//         اذهب لتسجيل الدخول الآن
//       </button>
//     </div>
//   );
// }

// export default AlertBox;


// !!!!!!!!!!!
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import Swal from "sweetalert2";
import { useAuth } from "../Context/AuthContext";

// دالة alert مستقلة
const AlertBox = (title, text, icon = "warning", onConfirm) => {
  Swal.fire({
    title,
    text,
    icon,
    confirmButtonColor: "#b36bff",
    background: "#1a1a1a",
    color: "#fff",
    confirmButtonText: "OK",
    customClass: {
      popup: "my-custom-popup",
      confirmButton: "my-confirm-btn",
    },
  }).then(() => {
    if (onConfirm) onConfirm();
  });
};

export default function ProtectedRoute({ children }) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [alertShown, setAlertShown] = useState(false);

  useEffect(() => {
    if (!user && !alertShown) {
      setAlertShown(true);
      AlertBox(
        "Login Required",
        "You must log in first ✨",
        "warning",
        () => navigate("/login")
      );
    }
  }, [user, alertShown, navigate]);

  if (!user) return null; // ما نعرضش المحتوى المحمي قبل login

  return children; // المستخدم موجود، نعرض المحتوى
}
