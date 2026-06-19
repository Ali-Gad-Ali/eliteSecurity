import React, { useState } from 'react';
import { useAuth } from "../Context/AuthContext";
import '../assets/Login.css'; // استدعاء ملف الأنماط

// import { useState } from "react";
import { useNavigate } from "react-router-dom";


export default function Login() {


  const [isSignUp, setIsSignUp] = useState(false); // false = Sign In, true = Sign Up

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState(""); // فقط للـ Sign Up

//   !

const [userName, setUserName] = useState(""); // الاسم الحالي
const [isNewUser, setIsNewUser] = useState(false); // لتحديد هل SignUp أو SignIn

const [showPopup, setShowPopup] = useState(false);

// 
  const navigate = useNavigate();
//!!!!!!!!!!!!!!
const [isLoginActive, setIsLoginActive] = useState(true);
  const [errors, setErrors] = useState({});
  const { login, register } = useAuth();


  const handleToggle = () => {
    setIsLoginActive(!isLoginActive);
    setErrors({});
  };

 const validateForm = (fullName, password) => {
  const newErrors = {};

  // الاسم: حروف بس، بدون أرقام أو مسافات
  if (!/^[A-Za-z]+$/.test(fullName)) {
    newErrors.username = "Name should contain letters only, no spaces or numbers.";
  }

  // الإيميل: صيغة صحيحة
//   if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
//     newErrors.email = "Please enter a valid email address.";
//   }

  // الباسورد: مش فاضي وأقل من 6 أحرف
  if (!password || password.length < 6) {
    newErrors.password = "Password must be at least 6 characters long.";
  }
if (isSignUp && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
  newErrors.email = "Please enter a valid email address.";
}

  return newErrors;
};



  
const handleSubmit = (e) => {
  e.preventDefault();

const validationErrors = validateForm(fullName, password);

  if (Object.keys(validationErrors).length > 0) {
    setErrors(validationErrors);
    return;
  }
  const nameToUse = fullName; // أو userName لو كان موجود
localStorage.setItem("userName", nameToUse);

// setItem("userName", nameToUse);


const avatar = "/user.png"; // أو حسب اختيار الجنس
  login({ name: fullName, avatar });
  localStorage.setItem("userName", fullName);

  localStorage.setItem("userName", fullName);
  localStorage.setItem("auth", "true");
  setShowPopup(true);

  setTimeout(() => {
    navigate("/");
  }, 1700);
};



  return (
<div className="allform">

  

    <div className="auth-container">
      <div className="logo-wrap">
    <div className="logo-img">
 
    </div>
    </div>
<div className="right">
        <div className="content">
          {/* <h1>Welcome.</h1>
          <p>Enter your credentials to access your dashboard.</p>
          <button className="learn">Learn more</button> */}
        </div>
      </div>


{showPopup && (
  <div className="popup-overlay">
    <div className="popup-box   gradient-popup">
        <div className="popup-check">
        <span>✔️</span>
      </div>
      <h3>
        {isNewUser
          ? `Welcome in our Community  ${fullName}! 🎉`
          : `Glad to see you again! ${fullName}! 👋`}
      </h3>
     <p>We hope you have a great experience with us.</p>

    </div>
  </div>


)}

      <div className="cardl">

    
{/* <div className="avatar-circles">
  <div className="circle circle-1"></div>
  <div className="circle circle-2"></div>
</div> */}


        {/* <h2>{isSignUp ? "Create Account" : "Welcome Back"}</h2> */}

        <form onSubmit={handleSubmit}>
            <h1 >{isSignUp ? "SignUp" : "Login"}</h1>
    
          {/* Full Name فقط في صفحة Sign Up */}

    <input className='field'
              type="text"
              placeholder="Full Name"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              required
            />
          {/* {errors.username && <span className="error">{errors.username}</span>} */}

{errors.username && <span className="error">{errors.username}</span>}


          {isSignUp && (
            <>   
             <input className='field'
            type="email"
            placeholder="Email Address"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
          {errors.email && <span className="error">{errors.email}</span>}
              </>
          ) 
         
          }
         



          <input className='field password-wrap'
            type="password"
            placeholder="Password"
            minLength="6"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
{errors.password && <span className="error">{errors.password}</span>}
  {/* <button className="toggle-eye" type="button" id="togglePassword" aria-label="Show/Hide password">
  <svg id="eyeOpen" viewBox="0 0 24 24" fill="none">
    <path d="M2.5 12s3.5-7 9.5-7 9.5 7 9.5 7-3.5 7-9.5 7-9.5-7-9.5-7Z" stroke="currentColor" strokeWidth="1.8"/>
    <circle cx="12" cy="12" r="3" stroke="currentColor" strokeWidth="1.8"/>
  </svg>
  <svg id="eyeOff" viewBox="0 0 24 24" fill="none" style={{ display: "none" }}>
    <path d="M3 3l18 18" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"/>
    <path d="M10.6 10.6a3 3 0 0 0 4.2 4.2" stroke="currentColor" strokeWidth="1.8"/>
    <path d="M6.2 6.8C4.2 8.4 2.9 10.8 2.5 12c0 0 3.5 7 9.5 7 1.8 0 3.4-.5 4.8-1.3" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"/>
    <path d="M9.1 5.4C10 5.1 11 5 12 5c6 0 9.5 7 9.5 7-.5 1.1-1.8 3.6-3.9 5.2" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"/>
  </svg>
</button> */}

<div className="row">
  <a href="#">Forgot password?</a>
  <label>
    <input type="checkbox" /> Remember me
  </label>
</div>

          <button className="main-btn" type="submit">
            {isSignUp ? "SIGN UP" : "SIGN IN"}
          </button>


          <div className="social">
  <a href="#" aria-label="WhatsApp">
    <svg viewBox="0 0 24 24" fill="none">
      <path d="M12 2a9.5 9.5 0 0 0-8.22 14.3L3 22l5.86-1.72A9.5 9.5 0 1 0 12 2Z" stroke="currentColor" strokeWidth="1.7" />
      <path d="M9.2 8.9c.2-.5.4-.5.6-.5h.4c.2 0 .4 0 .5.3l.8 1.9c.1.2.1.4 0 .6l-.4.5c-.1.1-.1.3 0 .4.4.7 1.3 1.6 2 2 .1.1.3.1.4 0l.6-.4c.2-.1.4-.1.6 0l1.8.9c.2.1.3.3.3.5 0 .8-.5 1.5-1.1 1.7-.6.2-1.2.1-2.7-.6-1.6-.7-2.9-2-3.7-3.4-.8-1.4-.9-2.2-.7-2.7Z" fill="currentColor"/>
    </svg>
  </a>

  <a href="#" aria-label="Facebook">
    <svg viewBox="0 0 24 24" fill="currentColor">
      <path d="M13.5 22v-8h2.7l.4-3H13.5V9.2c0-.9.3-1.5 1.5-1.5h1.6V5.1c-.3 0-1.3-.1-2.5-.1-2.5 0-4.1 1.5-4.1 4.3V11H7.6v3H10v8h3.5Z"/>
    </svg>
  </a>

  <a href="#" aria-label="Instagram">
    <svg viewBox="0 0 24 24" fill="none">
      <rect x="6.2" y="6.2" width="11.6" height="11.6" rx="3.2" stroke="currentColor" strokeWidth="1.7"/>
      <path d="M12 15.2a3.2 3.2 0 1 0 0-6.4 3.2 3.2 0 0 0 0 6.4Z" stroke="currentColor" strokeWidth="1.7"/>
      <path d="M16.6 7.9h.01" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round"/>
    </svg>
  </a>

  <a href="#" aria-label="LinkedIn">
    <svg viewBox="0 0 24 24" fill="currentColor">
      <path d="M6.9 9.2H4.3V20h2.6V9.2ZM5.6 8.1a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3ZM20 20h-2.6v-5.4c0-1.3-.5-2.1-1.7-2.1-1 0-1.6.7-1.9 1.3-.1.3-.1.7-.1 1.1V20H11V9.2h2.5v1.5c.3-.6 1.2-1.7 2.9-1.7 2.1 0 3.6 1.4 3.6 4.4V20Z"/>
    </svg>
  </a>

  <a href="#" aria-label="X">
    <svg viewBox="0 0 24 24" fill="currentColor">
      <path d="M18.6 2H21l-5.9 6.7L22 22h-6.7l-5.2-6.8L4.1 22H2l6.5-7.4L2 2h6.8l4.7 6.1L18.6 2Zm-1 18h1.3L7.1 3.9H5.7L17.6 20Z"/>
    </svg>
  </a>
</div>

        </form>

        <p className="switch-text">
          {isSignUp ? (
            <>
              Already have an account?{" "}
              <span onClick={() => setIsSignUp(false)}>Sign In</span>
            </>
          ) : (
            <>
              Not a member?{" "}
              <span onClick={() => setIsSignUp(true)}>Sign Up</span>
            </>
          )}
        </p>
      </div>


        </div>

    </div>
  );
}


//  const handleLogin = (e) => {
//     e.preventDefault();
//     const username = e.target.username.value.trim();
//     const password = e.target.password.value.trim();
//     const gender = e.target.gender.value;
//     const validationErrors = validateForm(username, password, gender);
//     if (Object.keys(validationErrors).length > 0) {
//       setErrors(validationErrors);
//       return;
//     }
//     const avatar = gender === "female" ? "/woman.png" : "/man.png";
//     login({ name: username, avatar });
//     navigate("/Device");
//   };

//   const handleRegister = (e) => {
//     e.preventDefault();
//     const username = e.target.username.value.trim();
//     const password = e.target.password.value.trim();
//     const gender = e.target.gender.value;
//     const validationErrors = validateForm(username, password, gender);
//     if (Object.keys(validationErrors).length > 0) {
//       setErrors(validationErrors);
//       return;
//     }
//     const avatar = gender === "female" ? "/woman.png" : "/man.png";
//     register({ name: username, avatar, password });
//     navigate("/Device");
//   };

// !!!!!!!!!!!
  // -------- Handle Submit -------- //

//   const handleSubmit = (e) => {
//     e.preventDefault();
 


//     const handleLogin = (e) => {
//     e.preventDefault();
//     const username = e.target.username.value.trim();
//     const password = e.target.password.value.trim();
//     const gender = e.target.gender.value;
//     const validationErrors = validateForm(username, password, gender);
//     if (Object.keys(validationErrors).length > 0) {
//       setErrors(validationErrors);
//       return;
//     }
//     const avatar = gender === "female" ? "/woman.png" : "/man.png";
//     login({ name: username, avatar });
//     navigate("/Device");
//   };




//  const handleRegister = (e) => {
//     e.preventDefault();
//     const username = e.target.username.value.trim();
//     const password = e.target.password.value.trim();
//     const gender = e.target.gender.value;
//     const validationErrors = validateForm(username, password, gender);
//     if (Object.keys(validationErrors).length > 0) {
//       setErrors(validationErrors);
//       return;
//     }
//     const avatar = gender === "female" ? "/woman.png" : "/man.png";
//     register({ name: username, avatar, password });
//     navigate("/Device");
//   };


    // if (isSignUp) {
      // ------- LOGIN ------- //
  

    // console.log("Creating Account:", fullName, email, password);
    // setUserName(fullName);
    // setIsNewUser(true);

    // حفظ الاسم في localStorage عشان نقدر نرحب بيه لاحقاً
    // localStorage.setItem("userName", fullName);

      
    // } else {
      // -------- SIGNUP -------- //
    //   console.log("Creating Account:", fullName, email, password);

//  console.log("Logging in with:", email, password);

//     const savedName = localStorage.getItem("userName") || "User";
//     setUserName(savedName);
//     setIsNewUser(false);

    // const savedName = localStorage.getItem("userName");
    // setUserName(savedName || "User");
    // setIsNewUser(false);

//     }

//     localStorage.setItem("auth", "true");
//  setShowPopup(true);
//        // !
//   setTimeout(() => {
//     navigate("/");
//   }, 1700);
// // !
//   };

//   // لو كله تمام، نسجل الدخول
//   const nameToUse = isSignUp ? fullName : userName; // الاسم الصحيح حسب الحالة
// const avatarToUse = "/woman.png"; // أو حسب اختيار الجنس لو عندك
// login({ name: nameToUse, avatar: avatarToUse });
// localStorage.

    // منطق الـ State لتخزين المدخلات
    // const [email, setEmail] = useState('');
    // const [password, setPassword] = useState('');
    // const [rememberMe, setRememberMe] = useState(false);

    // دالة التعامل مع تسجيل الدخول
    // const handleLogin = (e) => {
    //     e.preventDefault(); 
    //     console.log('Attempting login with:', email);
    //     // يمكنك إضافة منطق التحقق والـ API هنا
    // };

//     return (
//         // الكلاس المسئول عن الخلفية البرتقالي والموف والتوسيط
//         <div className="login-container"> 
            
//             {/* صندوق تسجيل الدخول بتأثير Glassmorphism */}
//             <div className="login-box"> 
                
//                 {/* الدائرة العلوية للأيقونة */}
//                 <div className="user-icon-circle">
//                     👤
//                 </div>

//                 <form onSubmit={handleLogin} className="login-form">
                    
//                     {/* حقل البريد الإلكتروني */}
//                     <div className="input-group">
//                         <span className="icon">🔒</span>
//                         <input 
//                             type="email" 
//                             placeholder="Email ID" 
//                             value={email}
//                             onChange={(e) => setEmail(e.target.value)}
//                             required
//                         />
//                     </div>

//                     {/* حقل كلمة المرور */}
//                     <div className="input-group">
//                         <span className="icon">🔑</span>
//                         <input 
//                             type="password" 
//                             placeholder="Password" 
//                             value={password}
//                             onChange={(e) => setPassword(e.target.value)}
//                             required
//                         />
//                     </div>



//                     <div className="options-row">
//                         {/* خيار تذكرني */}
//                         <label className="remember-me">
//                             <input 
//                                 type="checkbox" 
//                                 checked={rememberMe}
//                                 onChange={(e) => setRememberMe(e.target.checked)}
//                             />
//                             Remember me
//                         </label>
//                         {/* رابط نسيان كلمة المرور */}
//                         <a href="#" className="forgot-password">Forgot Password?</a>
//                     </div>

//                     {/* زر تسجيل الدخول */}
//                     <button type="submit" className="login-button">
//                         LOGIN
//                     </button>
//                 </form>
//             </div>
//         </div>
//     );
// }

// ملاحظة: لم نعد بحاجة إلى سطر 'export default Login;' منفصل لأنه تم دمجه في تصريح الدالة.