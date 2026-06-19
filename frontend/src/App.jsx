


import { useState ,useEffect} from 'react'
import { BrowserRouter, Routes, Route } from "react-router-dom";

// import Sidebar from "./Components/Slid"; // أو اسمه Slid.jsx


// import Intro from './Components/intro';
import reactLogo from './assets/react.svg'
import viteLogo from '/vite.svg'
import './App.css'
// import SystemHealthDashboard from './Components/SystemHealthDashboard'
import AdminDashboard from './Components/Dah'

// !
// import React, { useState } from "react";
import Sidebar from "./Components/Slid";
import Navbar from "./Components/Nav";
import Content from "./Components/Content";
import "./Components/styles.css";

// import HomePage from "./Components/HomePage";

import Devices from "./Components/Devices";

import Alertss from "./Components/Alertss";

// import Network from "./Components/Network";
import GSMPage from './Components/GSMPage';
import Settings from './Components/Settings';
import LoginForm from './Components/LoginForm';

import Logs from './Components/Logs';
import Logout from './Components/Logout';

import Malware from './Components/Malware'
import ProtectedRoute from "./Components/ProtectedRoute";
import { useAuth } from "./Context/AuthContext";
import Footer from './Components/Footer';
import DashHome from './Components/DashHome';
// import Alertss from './Components/Alertss';
// import Devices from "./Devices";
// import Login from './Components/login';
// import Login from './Components/LoginS';


// import { Login, Signup } from './Components/LoginS';

import ProgressC from './Components/ProgressC';
import Login  from './Components/login';
// import Footer from './Components/Footer';
function App() {

//  const [isLogin, setIsLogin] = useState(false);
const [dark, setDark] = useState(true);
const [expand, setExpand] = useState(false);


//  const [showIntro, setShowIntro] = useState(true);

  // إذا Intro ظاهر، أرجعها فورًا
  // if (showIntro) {
  //   return <Intro onFinish={() => setShowIntro(false)} />;
  // }

// const [fadeOt, setFadeOut] = useState(true);
  const { user } = useAuth();


  
  return (

    <BrowserRouter>

     {/* <div className="container">
      <div className={`card ${isLogin ? "show" : "hide"}`}>
        <div className="avatar"></div>

        {isLogin ? (
          <Login switchPage={() => setIsLogin(false)} />
        ) : (
          <Signup switchPage={() => setIsLogin(true)} />
        )}
      </div>
    </div> */}

      <div className={dark ? "dark-theme" : "light-theme"}>
        <div className="app-container">
          <Sidebar expand={expand} setExpand={setExpand} />

          {/* {user && <Sidebar expand={expand} setExpand={setExpand} />} */}

          <div className="content-wrapper">
            <Navbar dark={dark} setDark={setDark} user={user} />

         

<Routes>
  <Route path="/" element={<DashHome/>} />  {/* مفتوحة */}
 {/* <Route path="/login" element={<Login />} /> */}
  <Route
    path="/Device"
    element={
      <ProtectedRoute>
         <Devices />
      </ProtectedRoute>
    }
  />

  <Route
    path="/Alerts"
    element={
      <ProtectedRoute>
      <Alertss/>
      </ProtectedRoute>
    }
  />

  <Route
    path="/Network"
    element={
      <ProtectedRoute>
       <Malware />
      </ProtectedRoute>
    }
  />
 <Route
                path="/Logs"
                element={
                  <ProtectedRoute>
                    <Logs />
                  </ProtectedRoute>
                }
              />
  <Route
                path="/Settings"
                element={
                  <ProtectedRoute>
                    <Settings />
                  </ProtectedRoute>
                }
              />
<Route
                path="/Health"
                element={
                  <ProtectedRoute>
                    <Content />
                  </ProtectedRoute>
                }
              />
          <Route
                path="/GSM"
                element={
                  <ProtectedRoute>
                    <GSMPage />
                  </ProtectedRoute>
                }
              />

  <Route path="/login" element={<Login />} />
  <Route path="/logout" element={<Logout />} />
  
</Routes>
<Footer />
          </div>
        </div>
      </div>
    </BrowserRouter>
  );
}
export default App;
