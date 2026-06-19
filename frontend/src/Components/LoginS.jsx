import React, { useState } from "react";
import "../assets/LoginS.css";



export function Login({ switchPage }) {
  return (
    <div className="form">
      {/* <input type="email" placeholder="Email ID" />
      <input type="password" placeholder="Password" /> */}
<div className="input-wrapper">
  <span className="iconL email-icon"></span>
  <input type="email" placeholder="Email ID" />
</div>


<div className="input-wrapper">
  <span className="iconL pass-icon"></span>
  <input type="password" placeholder="Password" />
</div>


      <div className="actions">
        <label>
          <input type="checkbox" /> Remember me
        </label>
        <a href="#">Forgot Password?</a>
      </div>

      <button className="btnL">LOGIN</button>

      <p className="switch-text">
        Don't have an account?{" "}
        <span onClick={switchPage}>Signup</span>
      </p>
    </div>
  );
}

export function Signup({ switchPage }) {
  return (
    <div className="form">
      {/* <input type="text" placeholder="Full Name" />
      <input type="email" placeholder="Email ID" />
      <input type="password" placeholder="Password" /> */}

<div className="input-wrapper">
  <span className="iconL user-icon"></span>
  <input type="text" placeholder="Full Name" />
</div>

<div className="input-wrapper">
  <span className="iconL email-icon"></span>
  <input type="email" placeholder="Email ID" />
</div>

<div className="input-wrapper">
  <span className="iconL pass-icon"></span>
  <input type="password" placeholder="Password" />
</div>

      <button className="btnL">SIGNUP</button>

      <p className="switch-text">
        Already have an account?{" "}
        <span onClick={switchPage}>Login</span>
      </p>
    </div>
  );
}
