
import React, { useEffect, useState } from 'react';
import { User } from '../../types';
import { Plus, Search, Shield, Calendar, Edit2, Trash2, User as UserIcon } from 'lucide-react';
import UserDialog from './UserDialog';
import { UserService } from '../../services/userService';
import { useAuth } from '../../context/AuthContext';
import { usePermission } from '../../hooks/usePermission';

const UserList: React.FC = () => {
    const { hasPermission } = usePermission();
    const { user: currentUser } = useAuth();
    const [users, setUsers] = useState<User[]>([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [isDialogOpen, setIsDialogOpen] = useState(false);
    const [selectedUser, setSelectedUser] = useState<User | null>(null);

    // Config-driven master admin protection — no hardcoded emails
    const protectedEmail = localStorage.getItem('admin_protected_email') || '';

    const fetchUsers = async () => {
        setLoading(true);
        try {
            const data = await UserService.getUsers();
            setUsers(data);
        } catch (error) {
            console.error('Error fetching users:', error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchUsers();
    }, []);

    const handleCreate = () => {
        setSelectedUser(null);
        setIsDialogOpen(true);
    };

    const handleEdit = (user: User) => {
        setSelectedUser(user);
        setIsDialogOpen(true);
    };

    const handleDelete = async (user: User) => {
        // Safety check: Don't allow deleting master admins or self
        const protectedEmail = localStorage.getItem('admin_protected_email') || '';
        if (protectedEmail && user.email === protectedEmail) {
            alert('Cannot delete master admin account.');
            return;
        }

        if (user.id === currentUser?.id) {
            alert('Cannot delete your own account.');
            return;
        }

        if (!window.confirm(`Are you sure you want to delete user "${user.name}"? This action cannot be undone.`)) return;

        setLoading(true);
        try {
            await UserService.deleteUser(user.id);
            await fetchUsers();
        } catch (err: unknown) {
            console.error('Failed to delete user:', err);
            alert('Failed to delete user: ' + (err instanceof Error ? err.message : 'Unknown error'));
        } finally {
            setLoading(false);
        }
    };

    // Filter users
    const filteredUsers = users.filter(user =>
        user.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        user.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
        user.role.toLowerCase().includes(searchTerm.toLowerCase())
    );

    const stats = {
        total: users.length,
        active: users.filter(u => u.status === 'Active').length,
        admins: users.filter(u => u.role === 'Admin').length,
        newUsers: users.filter(u => {
            if (!u?.createdAt) return false;
            const date = new Date(u.createdAt);
            const now = new Date();
            return date.getMonth() === now.getMonth() && date.getFullYear() === now.getFullYear();
        }).length
    };

    return (
        <div className="space-y-6">
            {/* Stats Grid */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm flex items-center justify-between">
                    <div>
                        <p className="text-slate-500 text-xs font-bold uppercase tracking-wider">Total Users</p>
                        <h3 className="text-2xl font-bold text-slate-800 mt-1">{stats.total}</h3>
                    </div>
                    <div className="p-3 bg-blue-50 text-blue-600 rounded-lg">
                        <UserIcon size={24} />
                    </div>
                </div>
                <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm flex items-center justify-between">
                    <div>
                        <p className="text-slate-500 text-xs font-bold uppercase tracking-wider">Active Users</p>
                        <h3 className="text-2xl font-bold text-slate-800 mt-1">{stats.active}</h3>
                    </div>
                    <div className="p-3 bg-green-50 text-green-600 rounded-lg">
                        <Shield size={24} />
                    </div>
                </div>
                <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm flex items-center justify-between">
                    <div>
                        <p className="text-slate-500 text-xs font-bold uppercase tracking-wider">Admins</p>
                        <h3 className="text-2xl font-bold text-slate-800 mt-1">{stats.admins}</h3>
                    </div>
                    <div className="p-3 bg-purple-50 text-purple-600 rounded-lg">
                        <Shield size={24} />
                    </div>
                </div>
                <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm flex items-center justify-between">
                    <div>
                        <p className="text-slate-500 text-xs font-bold uppercase tracking-wider">New (Month)</p>
                        <h3 className="text-2xl font-bold text-slate-800 mt-1">{stats.newUsers}</h3>
                    </div>
                    <div className="p-3 bg-indigo-50 text-indigo-600 rounded-lg">
                        <Calendar size={24} />
                    </div>
                </div>
            </div>

            <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
                {/* Header */}
                <div className="p-6 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                        <h2 className="text-xl font-bold text-slate-800">User Management</h2>
                        <p className="text-slate-500 text-sm">Manage system access and permissions</p>
                    </div>
                    <div className="flex items-center gap-3">
                        <div className="relative">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                            <input
                                type="text"
                                placeholder="Search users..."
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                className="pl-10 pr-4 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none w-64"
                            />
                        </div>
                        {hasPermission('users.manage') && (
                            <button
                                onClick={handleCreate}
                                className="flex items-center gap-2 px-5 py-2.5 bg-slate-900 text-white text-sm font-medium rounded-lg hover:bg-slate-800 transition-all active:scale-95 btn-touch"
                            >
                                <Plus size={18} />
                                Add User
                            </button>
                        )}
                    </div>
                </div>

                {/* List */}
                <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                        <thead className="bg-slate-50 text-slate-600 font-medium border-b border-slate-200">
                            <tr>
                                <th className="px-6 py-4">User</th>
                                <th className="px-6 py-4">Role</th>
                                <th className="px-6 py-4">Status</th>
                                <th className="px-6 py-4">Last Login</th>
                                <th className="px-6 py-4 text-right">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {loading ? (
                                Array.from({ length: 5 }).map((_, i) => (
                                    <tr key={i} className="animate-pulse">
                                        <td className="px-6 py-4"><div className="h-10 bg-slate-100 rounded-full w-48"></div></td>
                                        <td className="px-6 py-4"><div className="h-6 bg-slate-100 rounded w-20"></div></td>
                                        <td className="px-6 py-4"><div className="h-6 bg-slate-100 rounded w-16"></div></td>
                                        <td className="px-6 py-4"><div className="h-6 bg-slate-100 rounded w-24"></div></td>
                                        <td className="px-6 py-4"></td>
                                    </tr>
                                ))
                            ) : filteredUsers.length === 0 ? (
                                <tr>
                                    <td colSpan={5} className="px-6 py-12 text-center text-slate-500">
                                        No users found matching your search.
                                    </td>
                                </tr>
                            ) : (
                                filteredUsers.map(user => (
                                    <tr key={user.id} className="hover:bg-slate-50 transition-colors group">
                                        <td className="px-6 py-4">
                                            <div className="flex items-center gap-3">
                                                <img
                                                    src={user.avatar}
                                                    alt={user.name}
                                                    className="w-10 h-10 rounded-full object-cover border border-slate-200"
                                                />
                                                <div>
                                                    <div className="font-medium text-slate-900">{user.name}</div>
                                                    <div className="text-slate-500 text-xs">{user.email}</div>
                                                </div>
                                            </div>
                                        </td>
                                        <td className="px-6 py-4">
                                            <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border
                                            ${user.role === 'Admin' ? 'bg-purple-50 text-purple-700 border-purple-200' :
                                                    user.role === 'Manager' ? 'bg-blue-50 text-blue-700 border-blue-200' :
                                                        user.role === 'HR' ? 'bg-teal-50 text-teal-700 border-teal-200' :
                                                            user.role === 'Recruiter' ? 'bg-indigo-50 text-indigo-700 border-indigo-200' :
                                                                user.role === 'Finance' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' :
                                                                    'bg-slate-100 text-slate-700 border-slate-200'
                                                }`}
                                            >
                                                <Shield size={12} />
                                                {user.role}
                                            </span>
                                        </td>
                                        <td className="px-6 py-4">
                                            <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border
                                            ${user.status === 'Active' ? 'bg-green-50 text-green-700 border-green-200' : 'bg-red-50 text-red-700 border-red-200'}`}
                                            >
                                                <span className={`w-1.5 h-1.5 rounded-full ${user.status === 'Active' ? 'bg-green-500' : 'bg-red-500'}`}></span>
                                                {user.status}
                                            </span>
                                        </td>
                                        <td className="px-6 py-4">
                                            <div className="flex items-center gap-2 text-slate-500">
                                                <Calendar size={14} />
                                                {user.lastLogin ? new Date(user.lastLogin).toLocaleDateString() : 'Never'}
                                            </div>
                                        </td>
                                        <td className="px-6 py-4 text-right">
                                            {hasPermission('users.manage') && (
                                                <div className="flex items-center justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                                                    <button
                                                        onClick={() => handleEdit(user)}
                                                        className="p-2 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                                                        title="Edit User"
                                                    >
                                                        <Edit2 size={16} />
                                                    </button>
                                                    <button
                                                        onClick={() => handleDelete(user)}
                                                        className={`p-2 rounded-lg transition-colors ${(protectedEmail && user.email === protectedEmail) || user.id === currentUser?.id
                                                            ? 'text-slate-200 cursor-not-allowed'
                                                            : 'text-slate-400 hover:text-red-600 hover:bg-red-50'}`}
                                                        title={(protectedEmail && user.email === protectedEmail) ? "Master Admin Protected" : "Delete User"}
                                                        disabled={(protectedEmail && user.email === protectedEmail) || user.id === currentUser?.id}
                                                    >
                                                        <Trash2 size={16} />
                                                    </button>
                                                </div>
                                            )}
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>

                <UserDialog
                    isOpen={isDialogOpen}
                    onClose={() => setIsDialogOpen(false)}
                    user={selectedUser}
                    onSave={fetchUsers}
                />
            </div>
        </div>
    );
};

export default UserList;
