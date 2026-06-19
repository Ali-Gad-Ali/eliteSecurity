
import React from "react";
import { Moon, Sun ,Bell, Search } from "lucide-react";

import "./styles.css"

 {/* <img  className="ELOGO" src="/llogo.png"></img> */}
      {/* <h1 style={{ fontSize: "26px", fontWeight: "bold" ,marginLeft:"24px",marginBottom:"4px"}}>ELITE</h1> */}

export default function Navbar({ dark, user, setDark }) {
  return (
    <nav className={`navbar ${dark ? "dark-theme" : ""}`}>
      <div className="logo">
       
</div>
      {/* <div className="navbar-search">
        <Search size={18} className="search-icon" />
        <input type="text" placeholder="Search..." className="search-input" />
      </div> */}

      <div className="navbar-icons">
        <button className="notification-btn">
          <Bell size={20} />
          <span className="notification-dot"></span>
        </button>

        {user ? (
          <div className="navbar-user">
          
            <img src={user.avatar} alt="avatar" className="user-avatar" />
              <span className="user-name">{user.name}</span>
          </div>
        ) : (
          <a href="/login" className="login-btn">Login</a>
        )}

  {/* <a href="/login" className="login-btn">Login</a> */}

        <button className="theme-btn" onClick={() => setDark(!dark)}>
          {dark ? <Sun /> : <Moon />}
        </button>
      </div>
    </nav>
  );
}
