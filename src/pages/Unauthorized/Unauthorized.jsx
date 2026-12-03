
import { useNavigate } from "react-router-dom";
import {
    ShieldAlert,
    ArrowLeft,
    Home,
    LockKeyhole
} from "lucide-react";
import "./Unauthorized.css";

function Unauthorized() {
    const navigate = useNavigate();

    return (
        <div className="unauthorized-page">
            <div className="unauthorized-card">

                <div className="unauthorized-visual">
                    <div className="unauthorized-circle">
                        <ShieldAlert size={76} strokeWidth={1.5} />
                    </div>

                    <div className="unauthorized-lock">
                        <LockKeyhole size={22} />
                    </div>
                </div>

                <div className="unauthorized-code">
                    ERROR 403
                </div>

                <h1>Access Denied!</h1>

                <p className="unauthorized-description">
                    Sorry, you don't have permission to access this page.
                    Your current account role does not allow this action.
                </p>

                <div className="unauthorized-info">
                    <ShieldAlert size={18} />
                    <span>
                        Please contact your administrator if you believe
                        this is a mistake.
                    </span>
                </div>

                <div className="unauthorized-actions">
                    <button
                        className="unauthorized-back-btn"
                        onClick={() => navigate("/")}
                    >
                        <Home size={18} />
                        Back to Dashboard
                    </button>

                    <button
                        className="unauthorized-secondary-btn"
                        onClick={() => navigate(-1)}
                    >
                        <ArrowLeft size={18} />
                        Go Back
                    </button>
                </div>

                <div className="unauthorized-footer">
                    <span>LAUNDRY MANAGEMENT SYSTEM</span>
                    <span>SECURITY PROTECTED</span>
                </div>

            </div>
        </div>
    );
}

export default Unauthorized;
