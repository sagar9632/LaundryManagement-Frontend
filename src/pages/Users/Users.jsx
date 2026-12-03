
import { useEffect, useMemo, useState } from "react";
import {
    Users as UsersIcon,
    UserPlus,
    Search,
    RefreshCw,
    Edit,
    KeyRound,
    UserCheck,
    UserX,
    X,
    ShieldCheck,
    AlertCircle
} from "lucide-react";

import api from "../../services/api";
import "./Users.css";

const roles = ["ADMIN", "MANAGER", "STAFF", "CASHIER"];

const emptyForm = {
    name: "",
    username: "",
    password: "",
    role: "STAFF"
};

const getErrorMessage = (error) =>
    error.response?.data?.message || "Something went wrong. Please try again.";

function Users() {
    const [users, setUsers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    const [search, setSearch] = useState("");
    const [roleFilter, setRoleFilter] = useState("ALL");
    const [statusFilter, setStatusFilter] = useState("ALL");

    const [userModal, setUserModal] = useState(false);
    const [editingUser, setEditingUser] = useState(null);
    const [form, setForm] = useState(emptyForm);
    const [saving, setSaving] = useState(false);
    const [formError, setFormError] = useState("");

    const [passwordModal, setPasswordModal] = useState(null);
    const [newPassword, setNewPassword] = useState("");
    const [passwordSaving, setPasswordSaving] = useState(false);

    const loadUsers = async (showRefresh = false) => {
        try {
            if (showRefresh) setRefreshing(true);
            else setLoading(true);

            setError("");

            const response = await api.get("/users");

            if (response.data.success) {
                setUsers(response.data.data || []);
            } else {
                setError("Unable to load users.");
            }
        } catch (err) {
            setError(getErrorMessage(err));
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    };

    useEffect(() => {
        loadUsers();
    }, []);

    const filteredUsers = useMemo(() => {
        return users.filter((user) => {
            const searchText = search.toLowerCase();

            const matchesSearch =
                user.name?.toLowerCase().includes(searchText) ||
                user.username?.toLowerCase().includes(searchText);

            const matchesRole =
                roleFilter === "ALL" || user.role === roleFilter;

            const matchesStatus =
                statusFilter === "ALL" ||
                (statusFilter === "ACTIVE" && Number(user.is_active) === 1) ||
                (statusFilter === "INACTIVE" && Number(user.is_active) === 0);

            return matchesSearch && matchesRole && matchesStatus;
        });
    }, [users, search, roleFilter, statusFilter]);

    const activeCount = users.filter(
        (user) => Number(user.is_active) === 1
    ).length;

    const inactiveCount = users.length - activeCount;

    const openCreateModal = () => {
        setEditingUser(null);
        setForm(emptyForm);
        setFormError("");
        setUserModal(true);
    };

    const openEditModal = (user) => {
        setEditingUser(user);
        setForm({
            name: user.name || "",
            username: user.username || "",
            password: "",
            role: user.role || "STAFF"
        });
        setFormError("");
        setUserModal(true);
    };

    const closeUserModal = () => {
        if (saving) return;
        setUserModal(false);
        setEditingUser(null);
        setForm(emptyForm);
        setFormError("");
    };

    const handleFormChange = (event) => {
        const { name, value } = event.target;

        setForm((previous) => ({
            ...previous,
            [name]: value
        }));
    };

    const handleSaveUser = async (event) => {
        event.preventDefault();
        setFormError("");

        if (!form.name.trim() || !form.username.trim()) {
            setFormError("Name and username are required.");
            return;
        }

        if (!editingUser && form.password.length < 8) {
            setFormError("Password must contain at least 8 characters.");
            return;
        }

        try {
            setSaving(true);

            if (editingUser) {
                await api.put(`/users/${editingUser.id}`, {
                    name: form.name.trim(),
                    username: form.username.trim(),
                    role: form.role
                });

                setSuccess("User updated successfully.");
            } else {
                await api.post("/users", {
                    name: form.name.trim(),
                    username: form.username.trim(),
                    password: form.password,
                    role: form.role
                });

                setSuccess("User created successfully.");
            }

            setUserModal(false);
            setEditingUser(null);
            setForm(emptyForm);
            await loadUsers(true);
        } catch (err) {
            setFormError(getErrorMessage(err));
        } finally {
            setSaving(false);
        }
    };

    const handleToggleStatus = async (user) => {
        const isActive = Number(user.is_active) === 1;
        const nextStatus = !isActive;

        const confirmed = window.confirm(
            `Are you sure you want to ${nextStatus ? "activate" : "deactivate"} ${user.name}?`
        );

        if (!confirmed) return;

        try {
            setError("");
            setSuccess("");

            await api.patch(`/users/${user.id}/status`, {
                is_active: nextStatus
            });

            setSuccess(
                nextStatus
                    ? "User activated successfully."
                    : "User deactivated successfully."
            );

            await loadUsers(true);
        } catch (err) {
            setError(getErrorMessage(err));
        }
    };

    const openPasswordModal = (user) => {
        setPasswordModal(user);
        setNewPassword("");
        setFormError("");
    };

    const handleResetPassword = async (event) => {
        event.preventDefault();
        setFormError("");

        if (newPassword.length < 8) {
            setFormError("Password must contain at least 8 characters.");
            return;
        }

        try {
            setPasswordSaving(true);

            await api.patch(`/users/${passwordModal.id}/password`, {
                password: newPassword
            });

            setPasswordModal(null);
            setNewPassword("");
            setSuccess(`Password reset for ${passwordModal.name}.`);
        } catch (err) {
            setFormError(getErrorMessage(err));
        } finally {
            setPasswordSaving(false);
        }
    };

    return (
        <div className="users-page">
            <div className="users-page-header">
                <div>
                    <div className="users-title-row">
                        <div className="users-title-icon">
                            <UsersIcon size={23} />
                        </div>
                        <div>
                            <h1>User Management</h1>
                            <p>Manage staff accounts, roles and access.</p>
                        </div>
                    </div>
                </div>

                <div className="users-header-actions">
                    <button
                        className="users-refresh-btn"
                        onClick={() => loadUsers(true)}
                        disabled={refreshing}
                        title="Refresh users"
                    >
                        <RefreshCw
                            size={17}
                            className={refreshing ? "users-spin" : ""}
                        />
                    </button>

                    <button
                        className="users-add-btn"
                        onClick={openCreateModal}
                    >
                        <UserPlus size={18} />
                        Add User
                    </button>
                </div>
            </div>

            {error && (
                <div className="users-alert users-alert-error">
                    <AlertCircle size={18} />
                    <span>{error}</span>
                    <button onClick={() => setError("")}>
                        <X size={16} />
                    </button>
                </div>
            )}

            {success && (
                <div className="users-alert users-alert-success">
                    <ShieldCheck size={18} />
                    <span>{success}</span>
                    <button onClick={() => setSuccess("")}>
                        <X size={16} />
                    </button>
                </div>
            )}

            <div className="users-summary-grid">
                <div className="users-summary-card">
                    <div className="users-summary-icon users-icon-total">
                        <UsersIcon size={21} />
                    </div>
                    <div>
                        <span>Total Users</span>
                        <h2>{users.length}</h2>
                    </div>
                </div>

                <div className="users-summary-card">
                    <div className="users-summary-icon users-icon-active">
                        <UserCheck size={21} />
                    </div>
                    <div>
                        <span>Active Users</span>
                        <h2>{activeCount}</h2>
                    </div>
                </div>

                <div className="users-summary-card">
                    <div className="users-summary-icon users-icon-inactive">
                        <UserX size={21} />
                    </div>
                    <div>
                        <span>Inactive Users</span>
                        <h2>{inactiveCount}</h2>
                    </div>
                </div>
            </div>

            <div className="users-table-card">
                <div className="users-table-heading">
                    <div>
                        <h3>All Users</h3>
                        <p>{filteredUsers.length} users found</p>
                    </div>
                </div>

                <div className="users-filters">
                    <div className="users-search">
                        <Search size={18} />
                        <input
                            type="text"
                            placeholder="Search by name or username..."
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                        />
                        {search && (
                            <button onClick={() => setSearch("")}>
                                <X size={16} />
                            </button>
                        )}
                    </div>

                    <select
                        value={roleFilter}
                        onChange={(e) => setRoleFilter(e.target.value)}
                    >
                        <option value="ALL">All Roles</option>
                        {roles.map((role) => (
                            <option key={role} value={role}>{role}</option>
                        ))}
                    </select>

                    <select
                        value={statusFilter}
                        onChange={(e) => setStatusFilter(e.target.value)}
                    >
                        <option value="ALL">All Status</option>
                        <option value="ACTIVE">Active</option>
                        <option value="INACTIVE">Inactive</option>
                    </select>
                </div>

                <div className="users-table-wrapper">
                    <table className="users-table">
                        <thead>
                            <tr>
                                <th>User</th>
                                <th>Username</th>
                                <th>Role</th>
                                <th>Status</th>
                                <th>Created At</th>
                                <th className="users-actions-heading">Actions</th>
                            </tr>
                        </thead>

                        <tbody>
                            {loading ? (
                                <tr>
                                    <td colSpan="6" className="users-empty">
                                        Loading users...
                                    </td>
                                </tr>
                            ) : filteredUsers.length === 0 ? (
                                <tr>
                                    <td colSpan="6" className="users-empty">
                                        No users found.
                                    </td>
                                </tr>
                            ) : (
                                filteredUsers.map((user) => (
                                    <tr key={user.id}>
                                        <td>
                                            <div className="users-user-cell">
                                                <div className="users-avatar">
                                                    {user.name?.charAt(0)?.toUpperCase()}
                                                </div>
                                                <div>
                                                    <strong>{user.name}</strong>
                                                    <small>ID: {user.id}</small>
                                                </div>
                                            </div>
                                        </td>

                                        <td>
                                            <span className="users-username">
                                                @{user.username}
                                            </span>
                                        </td>

                                        <td>
                                            <span className={`users-role users-role-${user.role?.toLowerCase()}`}>
                                                {user.role}
                                            </span>
                                        </td>

                                        <td>
                                            <span className={`users-status ${Number(user.is_active) === 1 ? "active" : "inactive"}`}>
                                                <span />
                                                {Number(user.is_active) === 1 ? "Active" : "Inactive"}
                                            </span>
                                        </td>

                                        <td>
                                            {user.created_at
                                                ? new Date(user.created_at).toLocaleDateString("en-IN", {
                                                    day: "2-digit",
                                                    month: "short",
                                                    year: "numeric"
                                                })
                                                : "—"}
                                        </td>

                                        <td>
                                            <div className="users-row-actions">
                                                <button
                                                    title="Edit user"
                                                    onClick={() => openEditModal(user)}
                                                >
                                                    <Edit size={16} />
                                                </button>

                                                <button
                                                    title="Reset password"
                                                    onClick={() => openPasswordModal(user)}
                                                >
                                                    <KeyRound size={16} />
                                                </button>

                                                <button
                                                    title={Number(user.is_active) === 1 ? "Deactivate user" : "Activate user"}
                                                    className={Number(user.is_active) === 1 ? "users-deactivate-action" : "users-activate-action"}
                                                    onClick={() => handleToggleStatus(user)}
                                                >
                                                    {Number(user.is_active) === 1
                                                        ? <UserX size={16} />
                                                        : <UserCheck size={16} />}
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {userModal && (
                <div className="users-modal-overlay" onMouseDown={closeUserModal}>
                    <div className="users-modal" onMouseDown={(e) => e.stopPropagation()}>
                        <div className="users-modal-header">
                            <div>
                                <h2>{editingUser ? "Edit User" : "Create New User"}</h2>
                                <p>{editingUser ? "Update account information and role." : "Add a new staff account to your system."}</p>
                            </div>
                            <button onClick={closeUserModal} disabled={saving}>
                                <X size={20} />
                            </button>
                        </div>

                        <form onSubmit={handleSaveUser}>
                            <div className="users-form-group">
                                <label>Full Name</label>
                                <input
                                    name="name"
                                    value={form.name}
                                    onChange={handleFormChange}
                                    placeholder="Enter full name"
                                    maxLength={100}
                                    required
                                />
                            </div>

                            <div className="users-form-group">
                                <label>Username</label>
                                <input
                                    name="username"
                                    value={form.username}
                                    onChange={handleFormChange}
                                    placeholder="Enter username"
                                    maxLength={50}
                                    required
                                />
                            </div>

                            {!editingUser && (
                                <div className="users-form-group">
                                    <label>Password</label>
                                    <input
                                        type="password"
                                        name="password"
                                        value={form.password}
                                        onChange={handleFormChange}
                                        placeholder="Minimum 8 characters"
                                        minLength={8}
                                        maxLength={72}
                                        required
                                    />
                                </div>
                            )}

                            <div className="users-form-group">
                                <label>User Role</label>
                                <select
                                    name="role"
                                    value={form.role}
                                    onChange={handleFormChange}
                                >
                                    {roles.map((role) => (
                                        <option key={role} value={role}>{role}</option>
                                    ))}
                                </select>
                            </div>

                            {formError && (
                                <div className="users-form-error">
                                    <AlertCircle size={16} />
                                    {formError}
                                </div>
                            )}

                            <div className="users-modal-actions">
                                <button
                                    type="button"
                                    className="users-cancel-btn"
                                    onClick={closeUserModal}
                                    disabled={saving}
                                >
                                    Cancel
                                </button>

                                <button
                                    type="submit"
                                    className="users-submit-btn"
                                    disabled={saving}
                                >
                                    {saving
                                        ? "Saving..."
                                        : editingUser ? "Save Changes" : "Create User"}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {passwordModal && (
                <div className="users-modal-overlay" onMouseDown={() => !passwordSaving && setPasswordModal(null)}>
                    <div className="users-modal users-password-modal" onMouseDown={(e) => e.stopPropagation()}>
                        <div className="users-modal-header">
                            <div>
                                <h2>Reset Password</h2>
                                <p>Set a new password for {passwordModal.name}.</p>
                            </div>
                            <button onClick={() => setPasswordModal(null)} disabled={passwordSaving}>
                                <X size={20} />
                            </button>
                        </div>

                        <form onSubmit={handleResetPassword}>
                            <div className="users-form-group">
                                <label>New Password</label>
                                <input
                                    type="password"
                                    value={newPassword}
                                    onChange={(e) => setNewPassword(e.target.value)}
                                    placeholder="Enter new password"
                                    minLength={8}
                                    maxLength={72}
                                    required
                                />
                            </div>

                            {formError && (
                                <div className="users-form-error">
                                    <AlertCircle size={16} />
                                    {formError}
                                </div>
                            )}

                            <div className="users-modal-actions">
                                <button
                                    type="button"
                                    className="users-cancel-btn"
                                    onClick={() => setPasswordModal(null)}
                                    disabled={passwordSaving}
                                >
                                    Cancel
                                </button>

                                <button
                                    type="submit"
                                    className="users-submit-btn"
                                    disabled={passwordSaving}
                                >
                                    {passwordSaving ? "Updating..." : "Reset Password"}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}

export default Users;
