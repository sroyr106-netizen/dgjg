// Theme Management
(function() {
    'use strict';
    
    // Get theme from localStorage or default to 'light'
    const getTheme = () => localStorage.getItem('theme') || 'light';
    
    // Set theme
    const setTheme = (theme) => {
        document.documentElement.setAttribute('data-theme', theme);
        localStorage.setItem('theme', theme);
    };
    
    // Initialize theme on page load
    const initTheme = () => {
        const currentTheme = getTheme();
        setTheme(currentTheme);
    };
    
    // Toggle theme
    const toggleTheme = () => {
        const currentTheme = getTheme();
        const newTheme = currentTheme === 'light' ? 'dark' : 'light';
        setTheme(newTheme);
    };
    
    // Initialize theme immediately
    initTheme();
    
    // Add event listener when DOM is ready
    document.addEventListener('DOMContentLoaded', () => {
        const themeToggleBtn = document.getElementById('themeToggle');
        
        if (themeToggleBtn) {
            themeToggleBtn.addEventListener('click', toggleTheme);
        }
    });
    
    // Expose toggleTheme globally for other scripts
    window.toggleTheme = toggleTheme;
    window.getTheme = getTheme;
})();
