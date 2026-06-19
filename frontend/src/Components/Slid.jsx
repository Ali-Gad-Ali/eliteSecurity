import React from "react";
import { Home, BarChart2, CreditCard, Settings } from "lucide-react";
import { Link } from "react-router-dom";
import { useState ,useEffect} from 'react'
import {
  Search,
  Bell,
  ShieldAlert,
  Radio,
  Activity,
  FileText,
  LogOut 

} from "lucide-react";

export default function Sidebar({ expand, setExpand }) {

  const [isLogin, setIsLogin] = useState(true); // true -> Login, false -> Signup
  const [showAuthDrawer, setShowAuthDrawer] = useState(false); // drawer visibility

 const items = [
  { icon: <Home size={22} />, label: "Home", path: "/" },
  { icon: <Search size={22} />, label: "Device Discovery", path: "/Device" },
  { icon: <Bell size={22} />, label: "Alerts", path: "/Alerts" },
  { icon: <ShieldAlert size={22} />, label: "Network Malware", path: "/Network" },
  { icon: <Radio size={22} />, label: "GSM Module", path: "/GSM" },
  { icon: <Activity size={22} />, label: "System Health", path: "/Health" },
  { icon: <Settings size={22} />, label: "Settings", path: "/Settings" },
  { icon: <FileText size={22} />, label: "Logs", path: "/Logs" },
  //  { icon: <LogOut size={22} />, label: "login", path: "/login" },
    { icon: <LogOut size={22} />, label: "logout", path: "/logout" },


    // { 
    //   icon: <LogOut size={22} />, 
    //   label: "Login / Signup", 
    //   action: () => setShowAuthDrawer(true) // نفتح الـ drawer عند الضغط
    //   ,path:"/login"
    // },
    // { 
    //   icon: <LogOut size={22} />, 
    //   label: "Logout", 
    //   path: "/" 
    // },
  ];


return (
  <>
<div
    className={`sidebar ${expand ? "sidebar-expanded" : "sidebar-collapsed"}`}
    onMouseEnter={() => setExpand(true)}
    onMouseLeave={() => setExpand(false)}
  >
    {items.map((item, i) => (
      <Link 
        to={item.path} 
        key={i} 
        className="sidebar-item"
      >
      <span className="icon">{item.icon}</span>
        {expand && <span className="sidebar-label">{item.label}</span>}
      </Link>
    ))}
  </div>

  { showAuthDrawer && (
        <div className="auth-drawer">
          <div className="drawer-header">
            <button onClick={() => setShowAuthDrawer(false)}>Close</button>
          </div>
          <div className="drawer-content">
            {isLogin ? (
              <Login switchPage={() => setIsLogin(false)} />
            ) : (
              <Signup switchPage={() => setIsLogin(true)} />
            )}
          </div>
        </div>
        )
      }
      
  </>
);
}