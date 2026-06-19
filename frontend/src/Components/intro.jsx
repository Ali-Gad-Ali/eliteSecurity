import React, { useEffect, useState } from 'react';
// import Logo from '../assets/logo.png';
import introVideo from '../assets/introoo.mp4';
import introSound from '../assets/introSound.mp3';
import '../assets/into.css';

export default function Intro({ onFinish }) {
  const [fadeOut, setFadeOut] = useState(false);

 useEffect(() => {
  const audio = new Audio(introSound);

  const enableSound = () => {
    audio.play().catch(e => console.log("Error:", e));
    window.removeEventListener("click", enableSound);
  };

  window.addEventListener("click", enableSound);

  // الفيد أوت
  const timer = setTimeout(() => {
    setFadeOut(true);
    setTimeout(() => {
      audio.pause();
      onFinish();
    }, 1000);
  }, 5000);

  return () => {
    clearTimeout(timer);
    window.removeEventListener("click", enableSound);
  };
}, [onFinish]);

  return (
    <div className={`intro-container ${fadeOut ? 'fade-out' : ''}`}>
      <video src={introVideo} autoPlay muted  className="intro-video" />
      <div className="logo-wrapper">
        {/* <img src={Logo} alt="Logo" className="logo-img" /> */}
      </div>
    </div>
  );
}
