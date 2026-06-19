import React, { useState } from 'react';
import { useAuth } from "../Context/AuthContext";
import { useNavigate } from "react-router-dom";
import '../assets/LoginForm.css'


// import React, { useState } from 'react';
// import { useAuth } from "../Context/AuthContext";
// import { useNavigate } from "react-router-dom";
// import '../assets/LoginForm.css';
// import React, { useState } from 'react';
// import { useAuth } from "../Context/AuthContext";
// import { useNavigate } from "react-router-dom";
// import '../assets/LoginForm.css';
// LoginRegisterPage.jsx
// import React, { useState } from "react";
// import "./LoginRegister.css";
// import { useAuth } from "../context/AuthContext"; // حسب استخدامك
// import { useNavigate } from "react-router-dom";

const LoginForm = () => {
  const [isLoginActive, setIsLoginActive] = useState(true);
  const [errors, setErrors] = useState({});
  const { login, register } = useAuth();
  const navigate = useNavigate();

  const handleToggle = () => {
    setIsLoginActive(!isLoginActive);
    setErrors({});
  };

  const validateForm = (username, password, gender) => {
    const newErrors = {};
    if (!/^[A-Za-z]+$/.test(username)) {
      newErrors.username = "Username should contain letters only.";
    }
    if (!password) {
      newErrors.password = "Password is required.";
    }
    if (!gender) {
      newErrors.gender = "Please select your gender.";
    }
    return newErrors;
  };

  const handleLogin = (e) => {
    e.preventDefault();
    const username = e.target.username.value.trim();
    const password = e.target.password.value.trim();
    const gender = e.target.gender.value;
    const validationErrors = validateForm(username, password, gender);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }
    const avatar = gender === "female" ? "/woman.png" : "/man.png";
    login({ name: username, avatar });
    navigate("/Device");
  };

  const handleRegister = (e) => {
    e.preventDefault();
    const username = e.target.username.value.trim();
    const password = e.target.password.value.trim();
    const gender = e.target.gender.value;
    const validationErrors = validateForm(username, password, gender);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }
    const avatar = gender === "female" ? "/woman.png" : "/man.png";
    register({ name: username, avatar, password });
    navigate("/Device");
  };

  return (
    <div className="main-container">
      {/* Info Panel */}
      <div className="form-info">
        <h2>{isLoginActive ? "WELCOME BACK!" : "HELLO, NEW USER!"}</h2>
        <p>
          {isLoginActive
            ? "This is your safe world"
            : "Create your account and join us!"}
        </p>
      </div>

      {/* Form Box */}
      <div className="form-box">
        {/* Login Form */}
        <form
          onSubmit={handleLogin}
          className={`form-login ${isLoginActive ? "active" : ""}`}
        >
          <h2>Login</h2>
          <div className="input-group">
            <input name="username" type="text" placeholder="Username" />
            {errors.username && <span className="error">{errors.username}</span>}
          </div>
          <div className="input-group">
            <input name="password" type="password" placeholder="Password" />
            {errors.password && <span className="error">{errors.password}</span>}
          </div>
          <div className="input-group">
            <select name="gender" defaultValue="">
              <option value="" disabled>Select Gender</option>
              <option value="male">Male</option>
              <option value="female">Female</option>
            </select>
            {errors.gender && <span className="error">{errors.gender}</span>}
          </div>
          <button type="submit" className="btn">Login</button>
          <p className="toggle-text">
            Don't have an account? <span onClick={handleToggle}>Sign Up</span>
          </p>
        </form>

        {/* Register Form */}
        <form
          onSubmit={handleRegister}
          className={`form-register ${!isLoginActive ? "active" : ""}`}
        >
          <h2>Sign Up</h2>
          <div className="input-group">
            <input name="username" type="text" placeholder="Username" />
            {errors.username && <span className="error">{errors.username}</span>}
          </div>
          <div className="input-group">
            <input className="pass" name="password" type="password" placeholder="Password" />
            {errors.password && <span className="error">{errors.password}</span>}
          </div>
          <div className="input-group">
            <select name="gender" defaultValue="">
              <option value="" disabled>Select Gender</option>
              <option value="male">Male</option>
              <option value="female">Female</option>
            </select>
            {errors.gender && <span className="error">{errors.gender}</span>}
          </div>
          <button type="submit" className="btn">Sign Up</button>
          <p className="toggle-text">
            Already have an account? <span onClick={handleToggle}>Login</span>
          </p>
        </form>
      </div>
    </div>
  );
};

export default LoginForm;
