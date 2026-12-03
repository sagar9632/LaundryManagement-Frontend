
import {
    Bell,
    Search,
    Sun,
    Moon
} from "lucide-react";

import { useAuth } from "../../context/AuthContext";
import { useTheme } from "../../context/ThemeContext";

export default function Topbar() {
    const { user } = useAuth();
    const { theme, toggleTheme } = useTheme();

    return (
        <header className="topbar">

            <div>
                <h2>Overview</h2>

                <p>
                    Welcome back, {user?.name || "User"}!
                    Here's your business overview.
                </p>
            </div>

            <div className="topbar-actions">

                <div className="search-box">
                    <Search size={18} />
                    <input placeholder="Search anything..." />
                </div>

                {/* Theme Toggle */}
                <button
                    type="button"
                    className="theme-toggle"
                    onClick={toggleTheme}
                    title={
                        theme === "light"
                            ? "Switch to Dark Mode"
                            : "Switch to Light Mode"
                    }
                    aria-label="Toggle theme"
                >
                    {theme === "light" ? (
                        <Moon size={20} />
                    ) : (
                        <Sun size={20} />
                    )}
                </button>

                <button
                    type="button"
                    className="icon-button"
                    aria-label="Notifications"
                >
                    <Bell size={20} />
                </button>

            </div>

        </header>
    );
}
