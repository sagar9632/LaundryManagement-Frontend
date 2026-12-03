
import { NavLink, useNavigate } from "react-router-dom";

import {
    LayoutDashboard,
    Users,
    Shirt,
    ClipboardList,
    CreditCard,
    Settings,
    Waves,
    LogOut,
    FileBarChart,
    UserCog,
    FileText
} from "lucide-react";

import { useAuth } from "../../context/AuthContext";

const menuItems = [
    { name: "Dashboard", path: "/", icon: LayoutDashboard },

    {
        name: "Customers",
        path: "/Customers",
        icon: Users,
        roles: ["ADMIN", "MANAGER"]
    },
    {
        name: "Services",
        path: "/services",
        icon: Shirt,
        roles: ["ADMIN", "MANAGER"]
    },
    {
        name: "Orders",
        path: "/orders",
        icon: ClipboardList
    },
    {
        name: "Payments",
        path: "/payments",
        icon: CreditCard,
        roles: ["ADMIN", "MANAGER", "CASHIER"]
    },
    {
        name: "Reports",
        path: "/reports",
        icon: FileText,
        roles: ["ADMIN", "MANAGER"]
    },
    {
        name: "User Management",
        path: "/users",
        icon: UserCog,
        roles: ["ADMIN"]
    },
    {
        name: "Settings",
        path: "/settings",
        icon: Settings,
        roles: ["ADMIN"]
    }
];

export default function Sidebar() {
    const { user, logout } = useAuth();
    const visibleMenuItems = menuItems.filter(
        (item) => !item.roles || item.roles.includes(user?.role)
    );
    
    const navigate = useNavigate();

    const handleLogout = () => {
        const confirmed = window.confirm(
            "Are you sure you want to logout?"
        );

        if (!confirmed) return;

        logout();
        navigate("/login", { replace: true });
    };

    const getRoleName = (role) => {
        const roles = {
            ADMIN: "Administrator",
            MANAGER: "Manager",
            STAFF: "Staff",
            CASHIER: "Cashier"
        };

        return roles[role] || role || "User";
    };

    const getInitials = (name) => {
        return (name || "User")
            .trim()
            .split(/\s+/)
            .slice(0, 2)
            .map(part => part.charAt(0).toUpperCase())
            .join("");
    };

    return (
        <aside className="sidebar">

            <div className="brand">
                <div className="brand-icon">
                    <Waves size={25} />
                </div>

                <div>
                    <h2>LaundryPro</h2>
                    <span>Management System</span>
                </div>
            </div>

            <p className="menu-label">MAIN MENU</p>

            <nav className="sidebar-menu">
                {visibleMenuItems.map((item) => {
                    const Icon = item.icon;

                    return (
                        <NavLink
                            key={item.path}
                            to={item.path}
                            end={item.path === "/"}
                            className={({ isActive }) =>
                                isActive
                                    ? "nav-link active"
                                    : "nav-link"
                            }
                        >
                            <Icon size={19} />
                            <span>{item.name}</span>
                        </NavLink>
                    );
                })}
            </nav>

            <div className="sidebar-footer">

                <div className="profile-avatar">
                    {getInitials(user?.name)}
                </div>

                <div className="profile-info">
                    <strong>{user?.name || "User"}</strong>
                    <span>{getRoleName(user?.role)}</span>
                </div>

                <button
                    type="button"
                    className="logout-button"
                    onClick={handleLogout}
                    title="Logout"
                    aria-label="Logout"
                >
                    <LogOut size={19} />
                </button>

            </div>

        </aside>
    );
}
