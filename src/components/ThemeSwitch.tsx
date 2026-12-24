import { useLayoutEffect, useState } from "react";

const cloudImage = "https://i.ibb.co/BKZ5z46/Mediamodifier-Design-Template.png";
const balloonImage =
  "https://i.ibb.co/rtvfLkh/kisspng-hot-air-ballooning-hot-air-balloon-festival-flight-balloon-festival-5b0c63bbf3e107-504475381.png";
const rocketImage =
  "https://i.ibb.co/LhFzH2X/kisspng-emoji-rocket-spacecraft-text-messaging-clip-art-rocket-5acb92ecc2cf10-049862491523290860798.png";

// Keeps its own state, so switching the theme doesn't re-render the board.
export const ThemeSwitch = () => {
  const [darkMode, setDarkMode] = useState(() => {
    const savedTheme = localStorage.getItem("theme");
    return savedTheme ? savedTheme === "dark" : window.matchMedia("(prefers-color-scheme: dark)").matches;
  });

  useLayoutEffect(() => {
    const root = document.documentElement;
    // Change every color at once; only the switch itself animates.
    root.classList.add("theme-changing");
    root.classList.toggle("dark", darkMode);
    document.body.classList.toggle("dark", darkMode);
    localStorage.setItem("theme", darkMode ? "dark" : "light");

    let frame = requestAnimationFrame(() => {
      frame = requestAnimationFrame(() => root.classList.remove("theme-changing"));
    });
    return () => cancelAnimationFrame(frame);
  }, [darkMode]);

  return (
    <label className="theme-switch" aria-label="Toggle dark mode">
      <input
        type="checkbox"
        id="theme-toggle"
        role="switch"
        aria-label="Toggle dark mode"
        checked={darkMode}
        onChange={() => setDarkMode((current) => !current)}
      />
      <span className="theme-slider">
        <img className="clouds cloud1" src={cloudImage} alt="" />
        <img className="clouds cloud2" src={cloudImage} alt="" />
        <span className="night"></span>
        <img className="balloon" src={balloonImage} alt="" />
        <span className="star star-1">✦</span>
        <span className="star star-2">✦</span>
        <span className="star star-3">✦</span>
        <span className="star star-4">✦</span>
        <span className="star star-5">✦</span>
        <img className="spaceship" src={rocketImage} alt="" />
      </span>
    </label>
  );
};
