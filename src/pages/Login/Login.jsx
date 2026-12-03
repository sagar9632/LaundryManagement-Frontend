
import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
    Eye,
    EyeOff,
    LockKeyhole,
    UserRound,
    Waves,
    Shirt,
    Sparkles,
    ArrowRight,
    ShieldCheck,
    ChartNoAxesCombined
} from "lucide-react";

import api from "../../services/api";
import { useAuth } from "../../context/AuthContext";
import "./Login.css";

export default function Login() {
    const navigate = useNavigate();
    const location = useLocation();
    const { login } = useAuth();

    const [username, setUsername] = useState("");
    const [password, setPassword] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [rememberMe, setRememberMe] = useState(false);
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);

    const handleSubmit = async (e) => {
        e.preventDefault();

        setError("");

        if (!username.trim() || !password) {
            setError("Please enter your username and password.");
            return;
        }

        try {
            setLoading(true);

            const response = await api.post("/auth/login", {
                username: username.trim(),
                password
            });

            const { token, user } = response.data?.data || {};

            if (!token || !user) {
                setError("Invalid login response from server.");
                return;
            }

            // Existing authentication context
            login(token, user);

            // Redirect to the page user originally requested
            const destination = location.state?.from?.pathname || "/";

            navigate(destination, { replace: true });

        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Unable to login. Please check your credentials."
            );
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="login-page">

            {/* LEFT BRANDING SECTION */}
            <section className="login-visual">

                <div className="visual-decoration visual-circle-one"></div>
                <div className="visual-decoration visual-circle-two"></div>

                <div className="visual-content">

                    <div className="login-brand">
                        <div className="login-brand-icon">
                            <Waves size={28} />
                        </div>

                        <div>
                            <h2>LaundryPro</h2>
                            <span>Management System</span>
                        </div>
                    </div>

                    <div className="visual-main">

                        <div className="visual-tag">
                            <Sparkles size={15} />
                            SMART BUSINESS MANAGEMENT
                        </div>

                        <h1>
                            Fresh clothes.
                            <br />
                            <span>Smarter business.</span>
                        </h1>

                        <p>
                            Simplify your laundry business with one powerful
                            platform. Manage customers, orders, services and
                            payments effortlessly.
                        </p>

                        <div className="visual-features">

                            <div className="visual-feature">
                                <div className="feature-icon">
                                    <Shirt size={21} />
                                </div>

                                <div>
                                    <strong>Smart Order Management</strong>
                                    <span>Track every order with ease</span>
                                </div>
                            </div>

                            <div className="visual-feature">
                                <div className="feature-icon">
                                    <ChartNoAxesCombined size={21} />
                                </div>

                                <div>
                                    <strong>Business Analytics</strong>
                                    <span>Keep your business organized</span>
                                </div>
                            </div>

                        </div>
                    </div>

                    <div className="visual-bottom">
                        <ShieldCheck size={17} />
                        <span>Secure & Reliable Business Management</span>
                    </div>

                </div>
            </section>

            {/* RIGHT LOGIN SECTION */}
            <section className="login-form-section">

                <div className="login-form-wrapper">

                    <div className="mobile-login-brand">
                        <div className="login-brand-icon">
                            <Waves size={25} />
                        </div>
                        <h2>LaundryPro</h2>
                    </div>

                    <div className="login-heading">
                        <span className="login-welcome">WELCOME BACK</span>

                        <h1>Sign in to your account</h1>

                        <p>
                            Enter your credentials to access your dashboard.
                        </p>
                    </div>

                    <form onSubmit={handleSubmit} className="login-form">

                        <div className="form-group">
                            <label htmlFor="username">Username</label>

                            <div className="login-input-wrapper">
                                <UserRound size={19} />

                                <input
                                    id="username"
                                    type="text"
                                    placeholder="Enter your username"
                                    value={username}
                                    onChange={(e) => setUsername(e.target.value)}
                                    autoComplete="username"
                                    required
                                    disabled={loading}
                                />
                            </div>
                        </div>

                        <div className="form-group">
                            <label htmlFor="password">Password</label>

                            <div className="login-input-wrapper">
                                <LockKeyhole size={19} />

                                <input
                                    id="password"
                                    type={showPassword ? "text" : "password"}
                                    placeholder="Enter your password"
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    autoComplete="current-password"
                                    required
                                    disabled={loading}
                                />

                                <button
                                    type="button"
                                    className="password-toggle"
                                    onClick={() => setShowPassword(!showPassword)}
                                    aria-label={
                                        showPassword ? "Hide password" : "Show password"
                                    }
                                >
                                    {showPassword
                                        ? <EyeOff size={19} />
                                        : <Eye size={19} />
                                    }
                                </button>
                            </div>
                        </div>

                        <div className="login-options">
                            <label className="remember-option">
                                <input
                                    type="checkbox"
                                    checked={rememberMe}
                                    onChange={(e) => setRememberMe(e.target.checked)}
                                />
                                <span>Remember me</span>
                            </label>
                        </div>

                        {error && (
                            <div className="login-error">
                                {error}
                            </div>
                        )}

                        <button
                            type="submit"
                            className="login-submit"
                            disabled={loading}
                        >
                            {loading ? (
                                <>
                                    <span className="login-spinner"></span>
                                    Signing in...
                                </>
                            ) : (
                                <>
                                    Sign In
                                    <ArrowRight size={19} />
                                </>
                            )}
                        </button>

                    </form>

                    <div className="login-security">
                        <ShieldCheck size={17} />
                        <span>Your connection is protected and secure.</span>
                    </div>

                    <div className="login-copyright">
                        © {new Date().getFullYear()} LaundryPro. All rights reserved.
                    </div>

                </div>

            </section>

        </div>
    );
}
