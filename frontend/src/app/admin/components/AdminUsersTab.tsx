import React, { useState, useEffect } from 'react';
import {
  Search,
  Filter,
  RefreshCw,
  Eye,
  UserCheck,
  UserX,
  UserMinus,
  Shield,
  Trash2,
  ChevronLeft,
  ChevronRight,
  MoreVertical,
  UserPlus,
  ShoppingCart,
  Calendar,
  X,
} from 'lucide-react';
import { UserSummary, DeletableUser } from '../types';

export interface PendingInvitationItem {
  email: string;
  role: 'USER' | 'ADMIN';
  name?: string;
  invitedBy?: string;
  walletBalance?: number;
  expiresAt: string | Date;
}

interface AdminUsersTabProps {
  search: string;
  setSearch: (s: string) => void;
  handleSearchSubmit: (e: React.FormEvent) => void;
  roleFilter: string;
  setRoleFilter: (r: string) => void;
  statusFilter: string;
  setStatusFilter: (s: string) => void;
  users: UserSummary[];
  loading: boolean;
  totalCount: number;
  page: number;
  totalPages: number;
  onPageChange: (p: number) => void;
  currentUser: any;
  isSuperadmin: boolean;
  actionLoading: boolean;
  deleteLoading: boolean;
  onInspectUser: (userId: string) => void;
  onToggleStatus: (userId: string, currentStatus: string) => void;
  onUpdateRole: (userId: string, targetRole: 'USER' | 'ADMIN') => void;
  onInitiateDelete: (user: DeletableUser) => void;
  canBlockUser: (user: any) => boolean;
  canDeleteUser: (user: any) => boolean;
  getInitials: (name?: string) => string;
  onOpenGenerateUser?: (defaultRole?: 'USER' | 'ADMIN') => void;
  onOpenAddAdmin?: () => void;
  pendingInvitations?: PendingInvitationItem[];
  onCancelInvitation?: (email: string) => void;
  onResendInvitation?: (email: string) => void;
  onReopenInvitation?: (inv: PendingInvitationItem) => void;
  crossRoleMatches?: any[];
  onSwitchRole?: (role: string) => void;
}

export default function AdminUsersTab({
  search,
  setSearch,
  handleSearchSubmit,
  roleFilter,
  setRoleFilter,
  statusFilter,
  setStatusFilter,
  users,
  loading,
  totalCount,
  page,
  totalPages,
  onPageChange,
  currentUser,
  isSuperadmin,
  actionLoading,
  deleteLoading,
  onInspectUser,
  onToggleStatus,
  onUpdateRole,
  onInitiateDelete,
  canBlockUser,
  canDeleteUser,
  getInitials,
  onOpenGenerateUser,
  onOpenAddAdmin,
  pendingInvitations,
  onCancelInvitation,
  onResendInvitation,
  onReopenInvitation,
  crossRoleMatches,
  onSwitchRole,
}: AdminUsersTabProps) {
  const [activeMenuId, setActiveMenuId] = useState<string | null>(null);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setActiveMenuId(null);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  return (
    <div className="font-admin space-y-5 animate-fadeIn text-[#1E293B] w-full min-w-0">
      {/* 1. FILTER & SEARCH CARD */}
      <div className="p-4 sm:p-5 rounded-2xl bg-[#FFFDF9] border border-[#E7D8C4] shadow-xs flex flex-col md:flex-row gap-4 items-center justify-between">
        {/* Search Form */}
        <form onSubmit={handleSearchSubmit} className="flex-1 w-full flex items-center gap-2.5">
          <div className="relative flex-1">
            <Search className="w-[16px] h-[16px] stroke-[1.75] text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search user by name or email (e.g. Priya, priya@astrovd.com)..."
              className="w-full pl-9 pr-9 py-2.5 rounded-xl border border-[#E7D8C4] bg-[#FFFDF9] focus:bg-[#FFFDF9] text-[13px] text-stone-900 font-normal placeholder:text-stone-400 focus:outline-none focus:border-stone-400 transition-all"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-700 p-0.5 cursor-pointer"
                title="Clear search"
                aria-label="Clear search"
              >
                <X className="w-3.5 h-3.5 stroke-[1.75]" />
              </button>
            )}
          </div>
          <button
            type="submit"
            className="px-5 py-2.5 rounded-full bg-[#5B0D15] hover:bg-[#480a11] text-white text-[12.5px] font-medium shadow-xs transition-colors cursor-pointer shrink-0"
          >
            Search
          </button>
        </form>

        {/* Filters */}
        <div className="flex items-center gap-3 w-full md:w-auto shrink-0">
          <div className="flex items-center gap-1.5 text-[12px] sm:text-[13px] text-stone-600">
            <Filter className="w-[15px] h-[15px] stroke-[1.75] text-stone-400 shrink-0" />
            <span className="font-medium hidden sm:inline text-stone-600">Role Filter:</span>
            <select
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
              className="px-3 py-1.5 rounded-xl border border-[#E7D8C4] bg-[#FFFDF9] text-[12px] sm:text-[13px] text-stone-800 font-medium focus:outline-none focus:border-stone-400 cursor-pointer"
            >
              <option value="">ALL</option>
              <option value="ADMIN">ADMIN</option>
              <option value="USER">USER</option>
              <option value="SUPERADMIN">SUPERADMIN</option>
            </select>
          </div>

          <div className="flex items-center gap-1.5 text-[12px] sm:text-[13px] text-stone-600">
            <span className="font-medium hidden sm:inline text-stone-600">Status:</span>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-3 py-1.5 rounded-xl border border-[#E7D8C4] bg-[#FFFDF9] text-[12px] sm:text-[13px] text-stone-800 font-medium focus:outline-none focus:border-stone-400 cursor-pointer"
            >
              <option value="">All Statuses</option>
              <option value="ACTIVE">ACTIVE</option>
              <option value="SUSPENDED">SUSPENDED</option>
            </select>
          </div>
        </div>
      </div>

      {/* 2. USERS DIRECTORY CARD */}
      <div className="p-5 sm:p-6 rounded-2xl bg-[#FFFDF9] border border-[#E7D8C4] shadow-xs space-y-4">
        {/* Card Header matching screenshot */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[#F1F3F5]">
          <div>
            <h3 className="text-[21px] sm:text-[22px] font-semibold text-stone-900 tracking-tight leading-tight">
              {roleFilter === 'ADMIN'
                ? 'Astrologers & Platform Administrators'
                : roleFilter === 'USER'
                ? 'Seekers & Devotee Users'
                : roleFilter === 'SUPERADMIN'
                ? 'Superadmin Platform Owners'
                : 'All Platform Accounts'}
            </h3>
            <p className="text-[12px] sm:text-[13px] font-normal text-stone-500 mt-1">
              {roleFilter === 'ADMIN'
                ? 'Manage verified astrologers and platform administrators with operational control.'
                : roleFilter === 'USER'
                ? 'Manage devotee seeker accounts, review booking history, and invite users.'
                : roleFilter === 'SUPERADMIN'
                ? 'Root platform accounts. Superadmins are provisioned via one-time bootstrap API.'
                : 'Browse and inspect all registered devotee seekers, astrologers, and admin platform accounts.'}
            </p>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {/* Dynamic Role Action Button */}
            {roleFilter === 'ADMIN' && (onOpenGenerateUser || onOpenAddAdmin) && (
              <button
                type="button"
                onClick={() => {
                  if (onOpenGenerateUser) {
                    onOpenGenerateUser('ADMIN');
                  } else if (onOpenAddAdmin) {
                    onOpenAddAdmin();
                  }
                }}
                className="px-4 py-2 rounded-full bg-[#5B0D15] hover:bg-[#480a11] text-white text-[12.5px] font-medium shadow-xs transition-colors flex items-center gap-1.5 cursor-pointer shrink-0"
              >
                <Shield className="w-[15px] h-[15px] stroke-[1.75] text-amber-200" />
                <span>Invite Admin</span>
              </button>
            )}

            {roleFilter === 'USER' && onOpenGenerateUser && (
              <button
                type="button"
                onClick={() => onOpenGenerateUser('USER')}
                className="px-4 py-2 rounded-full bg-[#5B0D15] hover:bg-[#480a11] text-white text-[12.5px] font-medium shadow-xs transition-colors flex items-center gap-1.5 cursor-pointer shrink-0"
              >
                <UserPlus className="w-[15px] h-[15px] stroke-[1.75] text-amber-200" />
                <span>Invite User</span>
              </button>
            )}

            {roleFilter === '' && onOpenGenerateUser && (
              <button
                type="button"
                onClick={() => onOpenGenerateUser('USER')}
                className="px-4 py-2 rounded-full bg-[#5B0D15] hover:bg-[#480a11] text-white text-[12.5px] font-medium shadow-xs transition-colors flex items-center gap-1.5 cursor-pointer shrink-0"
              >
                <UserPlus className="w-[15px] h-[15px] stroke-[1.75] text-amber-200" />
                <span>Create User</span>
              </button>
            )}

            {/* Note: In SUPERADMIN role (roleFilter === 'SUPERADMIN'), no button is shown */}

            <span className="text-[12px] sm:text-[13px] font-medium text-stone-500 shrink-0">
              Showing {users.length} of {totalCount}{' '}
              {roleFilter === 'ADMIN'
                ? 'astrologers & admins'
                : roleFilter === 'USER'
                ? 'users & seekers'
                : roleFilter === 'SUPERADMIN'
                ? 'superadmins'
                : 'accounts'}
            </span>
          </div>
        </div>

        {loading ? (
          <div className="py-16 text-center text-[13px] font-normal text-stone-500 space-y-2">
            <RefreshCw className="w-5 h-5 stroke-[1.75] animate-spin mx-auto text-[#7A1F3D]" />
            <p>Loading account records...</p>
          </div>
        ) : users.length === 0 ? (
          <div className="py-16 text-center space-y-3">
            <div className="w-11 h-11 mx-auto rounded-2xl bg-stone-100 text-stone-500 flex items-center justify-center">
              <Search className="w-5 h-5 stroke-[1.75]" />
            </div>
            {search.trim() ? (
              <div className="space-y-1.5">
                <p className="text-[14px] font-medium text-stone-800">
                  No accounts found matching &ldquo;{search.trim()}&rdquo;
                </p>
                <p className="text-[12px] text-stone-500 max-w-md mx-auto">
                  No accounts matched your search in {roleFilter ? `${roleFilter} accounts` : 'any role'}.
                </p>
                <div className="pt-2 flex items-center justify-center gap-2">
                  <button
                    type="button"
                    onClick={() => setSearch('')}
                    className="px-3.5 py-1.5 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-700 text-[12px] font-medium transition-colors cursor-pointer"
                  >
                    Clear Search
                  </button>
                  {roleFilter && (
                    <button
                      type="button"
                      onClick={() => setRoleFilter('')}
                      className="px-3.5 py-1.5 rounded-xl bg-[#5B0D15] hover:bg-[#480a11] text-white text-[12px] font-medium transition-colors cursor-pointer"
                    >
                      Search All Roles
                    </button>
                  )}
                </div>

                {crossRoleMatches && crossRoleMatches.length > 0 && (
                  <div className="mt-4 p-4 rounded-2xl bg-amber-50 border border-amber-200 text-amber-950 max-w-md mx-auto text-[12px] space-y-2 text-left shadow-xs animate-fadeIn">
                    <div className="flex items-center gap-2 font-medium text-amber-900">
                      <Shield className="w-4 h-4 stroke-[1.75] text-amber-700" />
                      <span>Account found under a different role</span>
                    </div>
                    <p className="text-[11.5px] text-stone-700 leading-relaxed font-normal">
                      We found <strong>{crossRoleMatches.length}</strong> account(s) matching &quot;{search}&quot; under platform role{' '}
                      <strong>{Array.from(new Set(crossRoleMatches.map((m: any) => m.role))).join(', ')}</strong>.
                    </p>
                    <div className="flex items-center gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => {
                          const target = crossRoleMatches[0]?.role;
                          if (onSwitchRole && target) onSwitchRole(target);
                          else if (target) setRoleFilter(target);
                        }}
                        className="px-3 py-1.5 rounded-xl bg-[#5B0D15] hover:bg-[#480a11] text-white font-medium text-[12px] shadow-xs cursor-pointer transition-colors"
                      >
                        Switch to {crossRoleMatches[0]?.role} Tab
                      </button>
                      <button
                        type="button"
                        onClick={() => setRoleFilter('')}
                        className="px-3 py-1.5 rounded-xl bg-[#FFFDF9] hover:bg-stone-100 border border-amber-300 text-stone-800 font-medium text-[12px] cursor-pointer transition-colors"
                      >
                        Show All Roles
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <p className="text-[13px] text-stone-500 font-normal">
                No accounts found matching your selected filters.
              </p>
            )}
          </div>
        ) : (
          <div className="w-full min-w-0">
            {/* Desktop & Tablet Table: Matches Screenshot Layout Perfectly */}
            <div className="hidden md:block w-full overflow-hidden rounded-xl border border-[#E7D8C4]">
              <table className="w-full table-fixed text-left divide-y divide-[#F1F3F5]">
                <thead className="bg-[#FAF9F7]">
                  <tr className="border-b border-stone-200/80 text-stone-400 uppercase tracking-wider font-medium text-[10.5px]">
                    <th className="py-2.5 pl-4 pr-3 w-[27%] font-medium truncate text-left">
                      {roleFilter === 'ADMIN'
                        ? 'Astrologer / Admin'
                        : roleFilter === 'USER'
                        ? 'Devotee / Seeker'
                        : roleFilter === 'SUPERADMIN'
                        ? 'Superadmin'
                        : 'Account / User'}
                    </th>
                    <th className="py-2.5 px-3 w-[13%] font-medium truncate text-center">Role</th>
                    <th className="py-2.5 px-3 w-[13%] font-medium truncate text-center">Status</th>
                    <th className="py-2.5 px-3 w-[13%] font-medium truncate text-center">Joined</th>
                    <th className="py-2.5 px-3 text-center w-[13%] font-medium truncate">Orders</th>
                    <th className="py-2.5 px-3 text-center w-[13%] font-medium truncate">Bookings</th>
                    <th className="py-2.5 pl-2 pr-4 text-right w-[8%] font-medium truncate">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F1F3F5] bg-[#FFFDF9]">
                  {users.map((u, index) => {
                    const isNearBottom = index >= users.length - 2 && users.length > 2;

                    return (
                      <tr
                        key={u.id}
                        onClick={() => onInspectUser(u.id)}
                        className="hover:bg-stone-50/70 transition-colors cursor-pointer group"
                        title="Click to inspect user details 360°"
                      >
                        {/* 1. Account / User (Burgundy Avatar + Name + Email) */}
                        <td className="py-3 pl-4 pr-3 align-middle overflow-hidden">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <div className="w-8 h-8 rounded-full bg-[#5B0D15] text-[#FDE68A] font-semibold text-[11px] flex items-center justify-center shrink-0 border border-[#7B121C]/30 shadow-2xs">
                              {getInitials(u.name)}
                            </div>
                            <div className="min-w-0 flex-1">
                              <div
                                className="font-medium text-[12.5px] sm:text-[13px] text-stone-900 group-hover:text-[#5B0D15] truncate transition-colors leading-snug"
                                title={u.name}
                              >
                                {u.name}
                              </div>
                              <div className="text-[10.5px] sm:text-[11px] font-normal text-stone-400 truncate mt-0.5" title={u.email}>
                                {u.email}
                              </div>
                            </div>
                          </div>
                        </td>

                        {/* 2. Role Badge - Center Aligned */}
                        <td className="py-3 px-3 text-center align-middle overflow-hidden">
                          <span
                            className={`inline-flex items-center justify-center px-2.5 py-0.5 rounded-full text-[10.5px] font-medium uppercase tracking-wider whitespace-nowrap shadow-2xs ${
                              u.role === 'SUPERADMIN'
                                ? 'bg-[#F3E8FF] text-[#9333EA]'
                                : u.role === 'ADMIN'
                                ? 'bg-[#FEF3C7] text-[#D97706]'
                                : 'bg-[#F4F4F5] text-[#52525B]'
                            }`}
                            title={u.role}
                          >
                            {u.role}
                          </span>
                        </td>

                        {/* 3. Status Pill - Center Aligned */}
                        <td className="py-3 px-3 text-center align-middle overflow-hidden">
                          <span
                            className={`inline-flex items-center justify-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10.5px] font-medium uppercase tracking-wider whitespace-nowrap shadow-2xs ${
                              u.status === 'ACTIVE'
                                ? 'bg-[#DCFCE7] text-[#16A34A]'
                                : 'bg-[#FFE4E6] text-[#E11D48]'
                            }`}
                            title={u.status}
                          >
                            <span
                              className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                                u.status === 'ACTIVE' ? 'bg-[#16A34A]' : 'bg-[#E11D48]'
                              }`}
                            />
                            <span>{u.status}</span>
                          </span>
                        </td>

                        {/* 4. Joined Date - Center Aligned */}
                        <td className="py-3 px-3 text-center align-middle overflow-hidden text-[12px] sm:text-[12.5px] font-normal text-stone-600 whitespace-nowrap" title={u.createdAt ? new Date(u.createdAt).toLocaleDateString() : 'Active Member'}>
                          {u.createdAt ? new Date(u.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : 'Active'}
                        </td>

                        {/* 5. Orders Count - Matches screenshot blue pill with cart icon, Center Aligned */}
                        <td className="py-3 px-3 text-center align-middle overflow-hidden">
                          <span
                            className="inline-flex items-center justify-center gap-1.5 px-2.5 py-0.5 rounded-lg bg-[#EFF6FF] text-[#2563EB] font-medium text-[12px] border border-[#BFDBFE]/60 whitespace-nowrap shadow-2xs"
                            title={`Orders: ${u._count?.orders ?? 0}`}
                          >
                            <ShoppingCart className="w-3.5 h-3.5 stroke-[1.75] text-[#2563EB]" />
                            <span>{u._count?.orders ?? 0}</span>
                          </span>
                        </td>

                        {/* 6. Bookings Count - Matches screenshot amber pill with calendar icon, Center Aligned */}
                        <td className="py-3 px-3 text-center align-middle overflow-hidden">
                          <span
                            className="inline-flex items-center justify-center gap-1.5 px-2.5 py-0.5 rounded-lg bg-[#FFFBEB] text-[#D97706] font-medium text-[12px] border border-[#FDE68A]/60 whitespace-nowrap shadow-2xs"
                            title={`Bookings: ${u._count?.bookings ?? 0}`}
                          >
                            <Calendar className="w-3.5 h-3.5 stroke-[1.75] text-[#D97706]" />
                            <span>{u._count?.bookings ?? 0}</span>
                          </span>
                        </td>

                        {/* 7. Actions */}
                        <td className="py-3 pl-2 pr-4 text-right align-middle">
                          <div className="flex items-center justify-end">
                            <div className="relative inline-block text-left">
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setActiveMenuId((prev) => (prev === u.id ? null : u.id));
                                }}
                                className={`p-1.5 rounded-lg border transition-colors cursor-pointer ${
                                  activeMenuId === u.id
                                    ? 'bg-stone-100 text-stone-900 border-stone-300'
                                    : 'border-transparent text-stone-400 hover:text-stone-700 hover:bg-stone-100 hover:border-stone-200'
                                }`}
                                title="Account actions"
                                aria-label={`Actions for ${u.name}`}
                              >
                                <MoreVertical className="w-[16px] h-[16px] stroke-[1.75]" />
                              </button>

                              {activeMenuId === u.id && (
                                <>
                                  <div
                                    className="fixed inset-0 z-30"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      setActiveMenuId(null);
                                    }}
                                  />
                                  <div
                                    onClick={(e) => e.stopPropagation()}
                                    className={`absolute right-0 z-40 w-48 rounded-2xl bg-[#FFFDF9] border border-[#E7D8C4] shadow-xl py-1 text-[13px] text-stone-700 animate-fadeIn ${
                                      isNearBottom ? 'bottom-full mb-1' : 'top-full mt-1'
                                    }`}
                                  >
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setActiveMenuId(null);
                                        onInspectUser(u.id);
                                      }}
                                      className="w-full px-3 py-2 text-left flex items-center gap-2 hover:bg-stone-50 hover:text-stone-900 transition-colors cursor-pointer font-medium"
                                    >
                                      <Eye className="w-[15px] h-[15px] stroke-[1.75] text-stone-500" />
                                      <span>Inspect Details</span>
                                    </button>

                                    {/* BLOCK / UNBLOCK TOGGLE */}
                                    {canBlockUser(u) && (
                                      <button
                                        type="button"
                                        disabled={actionLoading}
                                        onClick={() => {
                                          setActiveMenuId(null);
                                          onToggleStatus(u.id, u.status);
                                        }}
                                        className={`w-full px-3 py-2 text-left flex items-center gap-2 transition-colors cursor-pointer font-medium ${
                                          u.status === 'ACTIVE'
                                            ? 'hover:bg-rose-50 text-rose-700'
                                            : 'hover:bg-emerald-50 text-emerald-700'
                                        }`}
                                      >
                                        {u.status === 'ACTIVE' ? (
                                          <>
                                            <UserX className="w-[15px] h-[15px] stroke-[1.75] text-rose-600" />
                                            <span>Suspend / Block</span>
                                          </>
                                        ) : (
                                          <>
                                            <UserCheck className="w-[15px] h-[15px] stroke-[1.75] text-emerald-600" />
                                            <span>Unblock Account</span>
                                          </>
                                        )}
                                      </button>
                                    )}

                                    {/* SUPERADMIN ROLE MANAGEMENT */}
                                    {isSuperadmin && u.id !== currentUser?.id && (
                                      <>
                                        {u.role === 'ADMIN' ? (
                                          <button
                                            type="button"
                                            disabled={actionLoading}
                                            onClick={() => {
                                              setActiveMenuId(null);
                                              onUpdateRole(u.id, 'USER');
                                            }}
                                            className="w-full px-3 py-2 text-left flex items-center gap-2 hover:bg-amber-50 text-amber-900 transition-colors cursor-pointer font-medium"
                                          >
                                            <UserMinus className="w-[15px] h-[15px] stroke-[1.75] text-amber-700" />
                                            <span>Demote to User</span>
                                          </button>
                                        ) : u.role === 'USER' ? (
                                          <button
                                            type="button"
                                            disabled={actionLoading}
                                            onClick={() => {
                                              setActiveMenuId(null);
                                              onUpdateRole(u.id, 'ADMIN');
                                            }}
                                            className="w-full px-3 py-2 text-left flex items-center gap-2 hover:bg-purple-50 text-purple-900 transition-colors cursor-pointer font-medium"
                                          >
                                            <Shield className="w-[15px] h-[15px] stroke-[1.75] text-purple-700" />
                                            <span>Promote to Admin</span>
                                          </button>
                                        ) : null}
                                      </>
                                    )}

                                    {/* DELETE USER */}
                                    {canDeleteUser(u) && (
                                      <button
                                        type="button"
                                        disabled={actionLoading || deleteLoading}
                                        onClick={() => {
                                          setActiveMenuId(null);
                                          onInitiateDelete(u);
                                        }}
                                        className="w-full px-3 py-2 text-left flex items-center gap-2 hover:bg-rose-50 text-rose-700 border-t border-stone-100 transition-colors cursor-pointer font-medium"
                                      >
                                        <Trash2 className="w-[15px] h-[15px] stroke-[1.75] text-rose-600" />
                                        <span>Permanently Delete</span>
                                      </button>
                                    )}
                                  </div>
                                </>
                              )}
                            </div>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile View: Clean Card Layout */}
            <div className="md:hidden space-y-3">
              {users.map((u, index) => {
                const isNearBottom = index >= users.length - 2 && users.length > 2;

                return (
                  <div
                    key={u.id}
                    onClick={() => onInspectUser(u.id)}
                    className="p-3.5 rounded-2xl bg-[#FFFDF9] border border-[#E7D8C4] shadow-xs hover:border-stone-300 transition-all cursor-pointer space-y-2.5"
                  >
                    {/* Top Row: User Avatar, Name, Email, Role & Menu */}
                    <div className="flex items-start justify-between gap-2 border-b border-[#F1F3F5] pb-2">
                      <div className="flex items-center gap-2.5 min-w-0 flex-1">
                        <div className="w-8 h-8 rounded-full bg-[#5B0D15] text-[#FDE68A] font-semibold text-[11px] flex items-center justify-center shrink-0 border border-[#7B121C]/30 shadow-2xs">
                          {getInitials(u.name)}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="font-medium text-[13px] text-stone-900 truncate leading-snug">{u.name}</div>
                          <div className="text-[11px] font-normal text-stone-400 truncate mt-0.5">{u.email}</div>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10.5px] font-medium uppercase tracking-wider ${
                            u.role === 'SUPERADMIN'
                              ? 'bg-[#F3E8FF] text-[#9333EA]'
                              : u.role === 'ADMIN'
                              ? 'bg-[#FEF3C7] text-[#D97706]'
                              : 'bg-[#F4F4F5] text-[#52525B]'
                          }`}
                        >
                          {u.role}
                        </span>

                        <div className="relative inline-block text-left">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setActiveMenuId((prev) => (prev === u.id ? null : u.id));
                            }}
                            className="p-1 rounded text-stone-400 hover:text-stone-700 cursor-pointer"
                            aria-label="Actions"
                          >
                            <MoreVertical className="w-[16px] h-[16px] stroke-[1.75]" />
                          </button>

                          {activeMenuId === u.id && (
                            <>
                              <div
                                className="fixed inset-0 z-30"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setActiveMenuId(null);
                                }}
                              />
                              <div
                                onClick={(e) => e.stopPropagation()}
                                className={`absolute right-0 z-40 w-44 rounded-2xl bg-[#FFFDF9] border border-[#E7D8C4] shadow-xl py-1 text-[13px] text-stone-700 animate-fadeIn ${
                                  isNearBottom ? 'bottom-full mb-1' : 'top-full mt-1'
                                }`}
                              >
                                <button
                                  type="button"
                                  onClick={() => {
                                    setActiveMenuId(null);
                                    onInspectUser(u.id);
                                  }}
                                  className="w-full px-3 py-2 text-left flex items-center gap-2 hover:bg-stone-50 font-medium cursor-pointer"
                                >
                                  <Eye className="w-[15px] h-[15px] stroke-[1.75] text-stone-500" />
                                  <span>Inspect Details</span>
                                </button>
                                {canBlockUser(u) && (
                                  <button
                                    type="button"
                                    disabled={actionLoading}
                                    onClick={() => {
                                      setActiveMenuId(null);
                                      onToggleStatus(u.id, u.status);
                                    }}
                                    className={`w-full px-3 py-2 text-left flex items-center gap-2 cursor-pointer font-medium ${
                                      u.status === 'ACTIVE' ? 'text-rose-700 hover:bg-rose-50' : 'text-emerald-700 hover:bg-emerald-50'
                                    }`}
                                  >
                                    {u.status === 'ACTIVE' ? <UserX className="w-[15px] h-[15px] stroke-[1.75]" /> : <UserCheck className="w-[15px] h-[15px] stroke-[1.75]" />}
                                    <span>{u.status === 'ACTIVE' ? 'Block User' : 'Unblock User'}</span>
                                  </button>
                                )}
                                {isSuperadmin && u.id !== currentUser?.id && (
                                  <button
                                    type="button"
                                    disabled={actionLoading}
                                    onClick={() => {
                                      setActiveMenuId(null);
                                      onUpdateRole(u.id, u.role === 'ADMIN' ? 'USER' : 'ADMIN');
                                    }}
                                    className="w-full px-3 py-2 text-left flex items-center gap-2 hover:bg-stone-50 font-medium cursor-pointer"
                                  >
                                    <Shield className="w-[15px] h-[15px] stroke-[1.75] text-purple-700" />
                                    <span>{u.role === 'ADMIN' ? 'Demote to User' : 'Make Admin'}</span>
                                  </button>
                                )}
                                {canDeleteUser(u) && (
                                  <button
                                    type="button"
                                    disabled={actionLoading || deleteLoading}
                                    onClick={() => {
                                      setActiveMenuId(null);
                                      onInitiateDelete(u);
                                    }}
                                    className="w-full px-3 py-2 text-left flex items-center gap-2 text-rose-700 hover:bg-rose-50 border-t border-stone-100 font-medium cursor-pointer"
                                  >
                                    <Trash2 className="w-[15px] h-[15px] stroke-[1.75] text-rose-600" />
                                    <span>Delete Account</span>
                                  </button>
                                )}
                              </div>
                            </>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Second Row: Status & Activity Counts */}
                    <div className="flex items-center justify-between text-[12px] pt-0.5">
                      <div className="flex items-center gap-2">
                        <span
                          className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10.5px] font-medium uppercase tracking-wider ${
                            u.status === 'ACTIVE'
                              ? 'bg-[#DCFCE7] text-[#16A34A]'
                              : 'bg-[#FFE4E6] text-[#E11D48]'
                          }`}
                        >
                          <span className={`w-1.5 h-1.5 rounded-full ${u.status === 'ACTIVE' ? 'bg-[#16A34A]' : 'bg-[#E11D48]'}`} />
                          <span>{u.status}</span>
                        </span>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-[#EFF6FF] text-[#2563EB] font-medium text-[11px] border border-[#BFDBFE]/60 shadow-2xs">
                          <ShoppingCart className="w-3 h-3 stroke-[1.75] text-[#2563EB]" />
                          <span>{u._count?.orders ?? 0}</span>
                        </span>
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-[#FFFBEB] text-[#D97706] font-medium text-[11px] border border-[#FDE68A]/60 shadow-2xs">
                          <Calendar className="w-3 h-3 stroke-[1.75] text-[#D97706]" />
                          <span>{u._count?.bookings ?? 0}</span>
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between pt-4 border-t border-[#F1F3F5] text-[12px] sm:text-[13px] font-normal text-stone-500">
            <span>
              Page {page} of {totalPages}
            </span>
            <div className="flex items-center gap-2">
              <button
                disabled={page <= 1}
                onClick={() => onPageChange(page - 1)}
                className="px-3 py-1.5 rounded-xl border border-[#E7D8C4] bg-[#FFFDF9] hover:bg-stone-50 disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-1 cursor-pointer font-medium transition-colors"
              >
                <ChevronLeft className="w-[15px] h-[15px] stroke-[1.75]" />
                Previous
              </button>
              <button
                disabled={page >= totalPages}
                onClick={() => onPageChange(page + 1)}
                className="px-3 py-1.5 rounded-xl border border-[#E7D8C4] bg-[#FFFDF9] hover:bg-stone-50 disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-1 cursor-pointer font-medium transition-colors"
              >
                Next
                <ChevronRight className="w-[15px] h-[15px] stroke-[1.75]" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
