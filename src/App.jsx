
import { Routes, Route, Navigate } from "react-router-dom";

import Sidebar from "./components/layout/Sidebar";
import Topbar from "./components/layout/Topbar";
import RoleRoute from "./components/RoleRoute";
import Unauthorized from "./pages/Unauthorized/Unauthorized";
import Dashboard from "./pages/Dashboard/Dashboard";
import Customers from "./pages/Customers/Customers";
import Services from "./pages/Services/Services";
import Login from "./pages/Login/Login";
import Orders from "./pages/Orders/Order";
import CreateOrder from "./pages/Orders/CreateOrder";
import OrderDetails from "./pages/Orders/OrderDetails";
import Payments from "./pages/Payments/Payments";
import Reports from "./pages/Reports/Reports";
import UserManagement from "./pages/Users/Users";
import ProtectedRoute from "./components/ProtectedRoute";
import { useAuth } from "./context/AuthContext";

function Placeholder({ title }) {
    return (
        <div className="content-card">
            <h2>{title}</h2>
            <p className="muted">
                This module will be developed next.
            </p>
        </div>
    );
}

export default function App() {
    const { isAuthenticated } = useAuth();

    return (
        <Routes>

            {/* Public Login Route */}
            <Route
                path="/login"
                element={
                    isAuthenticated
                        ? <Navigate to="/" replace />
                        : <Login />
                }
            />

            {/* Protected Dashboard Layout */}
            <Route element={<ProtectedRoute />}>
                <Route
                    path="/*"
                    element={
                        <div className="app-layout">
                            <Sidebar />

                            <main className="main-content">
                                <Topbar />

                                <div className="page-content">
                                    <Routes>
                                        {/* All Roles */}
                                        <Route path="/" element={<Dashboard />} />
                                        <Route path="/orders" element={<Orders />} />
                                        <Route path="/orders/:id" element={<OrderDetails />} />

                                        {/* ADMIN + MANAGER */}
                                        <Route
                                            path="/customers"
                                            element={
                                                <RoleRoute allowedRoles={["ADMIN", "MANAGER"]}>
                                                    <Customers />
                                                </RoleRoute>
                                            }
                                        />

                                        <Route
                                            path="/services"
                                            element={
                                                <RoleRoute allowedRoles={["ADMIN", "MANAGER"]}>
                                                    <Services />
                                                </RoleRoute>
                                            }
                                        />

                                        <Route
                                            path="/orders/create"
                                            element={
                                                <RoleRoute allowedRoles={["ADMIN", "MANAGER"]}>
                                                    <CreateOrder />
                                                </RoleRoute>
                                            }
                                        />

                                        <Route
                                            path="/reports"
                                            element={
                                                <RoleRoute allowedRoles={["ADMIN", "MANAGER"]}>
                                                    <Reports />
                                                </RoleRoute>
                                            }
                                        />

                                        {/* ADMIN ONLY */}
                                        <Route
                                            path="/users"
                                            element={
                                                <RoleRoute allowedRoles={["ADMIN"]}>
                                                    <UserManagement />
                                                </RoleRoute>
                                            }
                                        />

                                        <Route
                                            path="/settings"
                                            element={
                                                <RoleRoute allowedRoles={["ADMIN"]}>
                                                    <Placeholder title="Settings" />
                                                </RoleRoute>
                                            }
                                        />

                                        {/* MANAGER + STAFF: status update is handled inside Orders */}
                                        {/* CASHIER + ADMIN + MANAGER: payment collection */}
                                        <Route
                                            path="/payments"
                                            element={
                                                <RoleRoute allowedRoles={["ADMIN", "MANAGER", "CASHIER"]}>
                                                    <Payments />
                                                </RoleRoute>
                                            }
                                        />

                                        <Route path="/unauthorized" element={<Unauthorized />} />

                                        <Route path="*" element={<Placeholder title="Page Not Found" />} />
                                    </Routes>
                                </div>
                            </main>
                        </div>
                    }
                />
            </Route>

        </Routes>
    );
}
