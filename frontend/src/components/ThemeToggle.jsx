import React, { useState, useEffect } from 'react';
import { Sun, Moon } from 'lucide-react';

export default function ThemeToggle() {
  const [isLight, setIsLight] = useState(() => {
    return localStorage.getItem('theme') === 'light' || 
      (!localStorage.getItem('theme') && window.matchMedia('(prefers-color-scheme: light)').matches);
  });

  useEffect(() => {
    if (isLight) {
      document.documentElement.classList.add('light');
      localStorage.setItem('theme', 'light');
    } else {
      document.documentElement.classList.remove('light');
      localStorage.setItem('theme', 'dark');
    }
  }, [isLight]);

  return (
    <button 
      onClick={() => setIsLight(!isLight)}
      className="btn btn-secondary btn-icon"
      style={{ padding: '0.6rem', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
      title={isLight ? 'Switch to Dark Mode' : 'Switch to Light Mode'}
    >
      {isLight ? <Moon size={20} /> : <Sun size={20} />}
    </button>
  );
}
