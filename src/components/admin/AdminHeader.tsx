'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
    BookOpen,
    Briefcase,
    ChevronDown,
    Euro,
    ExternalLink,
    FileText,
    Gavel,
    Inbox,
    Landmark,
    LayoutDashboard,
    LogOut,
    Map,
    Menu,
    Plus,
    Settings,
    ShieldCheck,
    Users,
    X,
} from 'lucide-react';
import { Logo } from '@/components/ui/Logo';
import { logoutAdmin } from '@/lib/actions/auth';

export type AdminHeaderRole = 'admin' | 'lawyer';

export interface AdminHeaderUser {
    name: string;
    email?: string;
}

interface AdminHeaderProps {
    role: AdminHeaderRole;
    user: AdminHeaderUser;
}

interface NavItem {
    href: string;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    exact?: boolean;
    aliases?: string[];
}

const SHARED_NAV_ITEMS: NavItem[] = [
    {
        href: '/admin',
        label: 'Panel',
        icon: LayoutDashboard,
        exact: true,
        aliases: ['/admin/dashboard'],
    },
    { href: '/admin/leads', label: 'Leads', icon: Inbox },
    { href: '/admin/clients', label: 'Clientes', icon: Users },
    { href: '/admin/cases', label: 'Casos', icon: Briefcase },
];

const ADMIN_PRIMARY_ITEMS: NavItem[] = [
    { href: '/admin/lawyers', label: 'Miembros', icon: Gavel },
    { href: '/admin/locations', label: 'Sedes', icon: Map },
    { href: '/admin/courts', label: 'Juzgados', icon: Landmark },
];

const ADMIN_SECONDARY_ITEMS: NavItem[] = [
    { href: '/admin/precios', label: 'Precios', icon: Euro },
    { href: '/admin/verifications', label: 'Verificaciones', icon: ShieldCheck },
    { href: '/admin/articles', label: 'Artículos', icon: FileText },
    { href: '/admin/knowledge', label: 'Conocimiento RAG', icon: BookOpen },
    { href: '/admin/ai-config', label: 'Instrucciones IA', icon: Settings },
];

function getInitials(name: string): string {
    const cleaned = name.trim();
    if (!cleaned) return 'A';
    const parts = cleaned.split(/\s+/).filter(Boolean);
    if (parts.length >= 2) {
        return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
    }
    return cleaned.slice(0, 2).toUpperCase();
}

function isNavItemActive(pathname: string, item: NavItem): boolean {
    if (item.aliases?.some((a) => pathname === a)) {
        return true;
    }
    if (item.exact) {
        return pathname === item.href;
    }
    return pathname === item.href || pathname.startsWith(`${item.href}/`);
}

export function AdminHeader({ role, user }: AdminHeaderProps) {
    const pathname = usePathname() || '/admin';
    const [mobileOpen, setMobileOpen] = useState(false);
    const [moreOpen, setMoreOpen] = useState(false);

    const isAdmin = role === 'admin';
    const allMobileItems = isAdmin
        ? [...SHARED_NAV_ITEMS, ...ADMIN_PRIMARY_ITEMS, ...ADMIN_SECONDARY_ITEMS]
        : SHARED_NAV_ITEMS;

    const isSecondaryMoreActive =
        isAdmin &&
        ADMIN_SECONDARY_ITEMS.some((item) => isNavItemActive(pathname, item));
    const isCompactPrimaryMoreActive =
        isAdmin &&
        ADMIN_PRIMARY_ITEMS.some((item) => isNavItemActive(pathname, item));

    useEffect(() => {
        if (!mobileOpen && !moreOpen) return;
        const onKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') {
                setMobileOpen(false);
                setMoreOpen(false);
            }
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, [mobileOpen, moreOpen]);

    const initials = getInitials(user.name);

    return (
        <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-sm border-b border-slate-200 font-sans">
            <div className="max-w-[1440px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
                {/* Left: Logo + WebAdmin + Nav */}
                <div className="flex items-center gap-3 shrink-0">
                    <Link
                        href="/admin"
                        className="inline-flex items-center gap-2 shrink-0 group focus:outline-none focus:ring-2 focus:ring-indigo-500 rounded-xl pr-1"
                    >
                        <Logo
                            variant="icon"
                            size="sm"
                            priority={false}
                            className="h-9"
                        />
                        <div className="leading-tight">
                            <span className="block text-base font-extrabold text-slate-900 tracking-tight">
                                WebAdmin
                            </span>
                            <span className="hidden sm:block text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                                {isAdmin ? 'Administración' : 'Área letrada'}
                            </span>
                        </div>
                    </Link>

                    {/* Desktop Navigation (>= 900px) */}
                    <nav
                        aria-label="Navegación de administración"
                        className="hidden min-[900px]:flex items-center gap-1 shrink-0"
                    >
                        {SHARED_NAV_ITEMS.map((item) => {
                            const Icon = item.icon;
                            const active = isNavItemActive(pathname, item);
                            return (
                                <Link
                                    key={item.href}
                                    href={item.href}
                                    className={`min-h-[38px] px-2.5 py-1.5 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                                        active
                                            ? 'bg-indigo-50 text-indigo-700 border border-indigo-200'
                                            : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100 border border-transparent'
                                    }`}
                                >
                                    <Icon className="w-4 h-4 shrink-0" />
                                    <span>{item.label}</span>
                                </Link>
                            );
                        })}

                        {isAdmin &&
                            ADMIN_PRIMARY_ITEMS.map((item) => {
                                const Icon = item.icon;
                                const active = isNavItemActive(pathname, item);
                                return (
                                    <Link
                                        key={item.href}
                                        href={item.href}
                                        className={`hidden xl:inline-flex min-h-[38px] px-2.5 py-1.5 rounded-xl text-xs font-semibold items-center gap-1.5 transition-colors whitespace-nowrap ${
                                            active
                                                ? 'bg-indigo-50 text-indigo-700 border border-indigo-200'
                                                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100 border border-transparent'
                                        }`}
                                    >
                                        <Icon className="w-4 h-4 shrink-0" />
                                        <span>{item.label}</span>
                                    </Link>
                                );
                            })}

                        {isAdmin && (
                            <div className="relative">
                                <button
                                    type="button"
                                    onClick={() => setMoreOpen((v) => !v)}
                                    aria-expanded={moreOpen}
                                    aria-haspopup="menu"
                                    className={`min-h-[38px] px-2.5 py-1.5 rounded-xl text-xs font-semibold inline-flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap ${
                                        isSecondaryMoreActive
                                            ? 'bg-indigo-50 text-indigo-700 border border-indigo-200'
                                            : isCompactPrimaryMoreActive
                                              ? 'max-xl:bg-indigo-50 max-xl:text-indigo-700 max-xl:border-indigo-200 text-slate-600 hover:text-slate-900 hover:bg-slate-100 border border-transparent'
                                              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100 border border-transparent'
                                    }`}
                                >
                                    <span>Más</span>
                                    <ChevronDown
                                        className={`w-3.5 h-3.5 transition-transform ${
                                            moreOpen ? 'rotate-180' : ''
                                        }`}
                                    />
                                </button>

                                {moreOpen && (
                                    <>
                                        <div
                                            className="fixed inset-0 z-10"
                                            onClick={() => setMoreOpen(false)}
                                            aria-hidden="true"
                                        />
                                        <div
                                            role="menu"
                                            className="absolute left-0 mt-1.5 w-52 bg-white rounded-2xl border border-slate-200 shadow-lg py-1.5 z-20"
                                        >
                                            {ADMIN_PRIMARY_ITEMS.map((item) => {
                                                const Icon = item.icon;
                                                const active = isNavItemActive(
                                                    pathname,
                                                    item
                                                );
                                                return (
                                                    <Link
                                                        key={item.href}
                                                        href={item.href}
                                                        role="menuitem"
                                                        onClick={() => setMoreOpen(false)}
                                                        className={`xl:hidden px-3.5 py-2.5 text-xs font-semibold flex items-center gap-2.5 transition-colors ${
                                                            active
                                                                ? 'bg-indigo-50 text-indigo-700'
                                                                : 'text-slate-700 hover:bg-slate-50'
                                                        }`}
                                                    >
                                                        <Icon className="w-4 h-4 shrink-0" />
                                                        <span>{item.label}</span>
                                                    </Link>
                                                );
                                            })}
                                            <div className="xl:hidden my-1 border-t border-slate-100" />
                                            {ADMIN_SECONDARY_ITEMS.map((item) => {
                                                const Icon = item.icon;
                                                const active = isNavItemActive(
                                                    pathname,
                                                    item
                                                );
                                                return (
                                                    <Link
                                                        key={item.href}
                                                        href={item.href}
                                                        role="menuitem"
                                                        onClick={() => setMoreOpen(false)}
                                                        className={`px-3.5 py-2.5 text-xs font-semibold flex items-center gap-2.5 transition-colors ${
                                                            active
                                                                ? 'bg-indigo-50 text-indigo-700'
                                                                : 'text-slate-700 hover:bg-slate-50'
                                                        }`}
                                                    >
                                                        <Icon className="w-4 h-4 shrink-0" />
                                                        <span>{item.label}</span>
                                                    </Link>
                                                );
                                            })}
                                        </div>
                                    </>
                                )}
                            </div>
                        )}
                    </nav>
                </div>

                {/* Right: Quick Action, User, Ver web, Cerrar sesión, Mobile Menu */}
                <div className="flex items-center gap-2 shrink-0">
                    {isAdmin && (
                        <Link
                            href="/admin/leads/new"
                            className="hidden min-[900px]:inline-flex min-h-[38px] px-2.5 xl:px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold items-center gap-1.5 shadow-xs transition-colors whitespace-nowrap shrink-0"
                        >
                            <Plus className="w-3.5 h-3.5 shrink-0" />
                            <span className="xl:hidden">Lead</span>
                            <span className="hidden xl:inline">Nuevo lead</span>
                        </Link>
                    )}

                    <Link
                        href="/"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="hidden min-[900px]:inline-flex min-h-[38px] px-2.5 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
                    >
                        <ExternalLink className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span>Ver web</span>
                    </Link>

                    <div className="hidden min-[900px]:flex items-center gap-2 pl-2 border-l border-slate-200 shrink-0">
                        <div
                            className="w-8 h-8 rounded-full bg-indigo-600 text-white font-bold text-xs flex items-center justify-center shrink-0"
                            title={user.email || user.name}
                        >
                            {initials}
                        </div>
                        <span className="hidden 2xl:inline text-xs font-semibold text-slate-700 max-w-[140px] truncate">
                            {user.name}
                        </span>
                    </div>

                    <form action={logoutAdmin} className="hidden min-[900px]:block shrink-0">
                        <button
                            type="submit"
                            title="Cerrar sesión"
                            aria-label="Cerrar sesión"
                            className="min-h-[38px] px-2.5 py-1.5 rounded-xl border border-slate-200 bg-white text-slate-500 hover:text-red-600 hover:border-red-200 hover:bg-red-50 transition-colors inline-flex items-center gap-1.5 text-xs font-semibold cursor-pointer shrink-0"
                        >
                            <LogOut className="w-4 h-4 shrink-0" />
                            <span className="hidden 2xl:inline">Cerrar sesión</span>
                        </button>
                    </form>

                    {/* Mobile Hamburger (< 900px) */}
                    <button
                        type="button"
                        onClick={() => setMobileOpen(true)}
                        aria-label="Abrir menú de administración"
                        aria-expanded={mobileOpen}
                        className="min-[900px]:hidden min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 cursor-pointer"
                    >
                        <Menu className="w-5 h-5" />
                    </button>
                </div>
            </div>

            {/* Mobile Drawer (< 900px) */}
            {mobileOpen && (
                <div
                    role="dialog"
                    aria-modal="true"
                    aria-label="Menú de administración"
                    className="fixed inset-0 z-50 min-[900px]:hidden flex"
                >
                    <div
                        className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs"
                        onClick={() => setMobileOpen(false)}
                        aria-hidden="true"
                    />

                    <aside className="relative z-10 w-80 max-w-[85vw] bg-white h-full shadow-2xl border-r border-slate-200 flex flex-col">
                        <div className="px-4 h-16 border-b border-slate-200 flex items-center justify-between">
                            <Link
                                href="/admin"
                                onClick={() => setMobileOpen(false)}
                                className="inline-flex items-center gap-2.5"
                            >
                                <Logo
                                    variant="icon"
                                    size="sm"
                                    priority={false}
                                    className="h-8"
                                />
                                <span className="text-base font-extrabold text-slate-900">
                                    WebAdmin
                                </span>
                            </Link>
                            <button
                                type="button"
                                onClick={() => setMobileOpen(false)}
                                aria-label="Cerrar menú"
                                className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 cursor-pointer"
                            >
                                <X className="w-5 h-5" />
                            </button>
                        </div>

                        {/* User summary */}
                        <div className="p-4 border-b border-slate-100 flex items-center gap-3 bg-slate-50/70">
                            <div className="w-10 h-10 rounded-full bg-indigo-600 text-white font-bold text-sm flex items-center justify-center shrink-0">
                                {initials}
                            </div>
                            <div className="min-w-0">
                                <p className="text-sm font-bold text-slate-900 truncate">
                                    {user.name}
                                </p>
                                <p className="text-xs text-slate-500">
                                    {isAdmin ? 'Administrador' : 'Abogado'}
                                </p>
                            </div>
                        </div>

                        {/* Navigation Links */}
                        <nav
                            aria-label="Navegación móvil de administración"
                            className="flex-1 overflow-y-auto p-3 space-y-1"
                        >
                            {allMobileItems.map((item) => {
                                const Icon = item.icon;
                                const active = isNavItemActive(pathname, item);
                                return (
                                    <Link
                                        key={item.href}
                                        href={item.href}
                                        onClick={() => setMobileOpen(false)}
                                        className={`min-h-[44px] px-3.5 py-2.5 rounded-xl text-sm font-semibold flex items-center gap-3 transition-colors ${
                                            active
                                                ? 'bg-indigo-50 text-indigo-700 border border-indigo-200'
                                                : 'text-slate-700 hover:bg-slate-100 border border-transparent'
                                        }`}
                                    >
                                        <Icon className="w-4 h-4 shrink-0" />
                                        <span>{item.label}</span>
                                    </Link>
                                );
                            })}

                            {isAdmin && (
                                <Link
                                    href="/admin/leads/new"
                                    onClick={() => setMobileOpen(false)}
                                    className="min-h-[44px] mt-2 px-3.5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-bold flex items-center gap-3 transition-colors"
                                >
                                    <Plus className="w-4 h-4 shrink-0" />
                                    <span>Nuevo lead</span>
                                </Link>
                            )}
                        </nav>

                        {/* Footer actions */}
                        <div className="p-3 border-t border-slate-200 space-y-2">
                            <Link
                                href="/"
                                target="_blank"
                                rel="noopener noreferrer"
                                onClick={() => setMobileOpen(false)}
                                className="min-h-[44px] px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-sm font-semibold flex items-center gap-3"
                            >
                                <ExternalLink className="w-4 h-4 text-slate-400" />
                                <span>Ver web</span>
                            </Link>

                            <form action={logoutAdmin}>
                                <button
                                    type="submit"
                                    className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-red-200 bg-red-50 hover:bg-red-100 text-red-700 text-sm font-bold flex items-center gap-3 cursor-pointer"
                                >
                                    <LogOut className="w-4 h-4" />
                                    <span>Cerrar sesión</span>
                                </button>
                            </form>
                        </div>
                    </aside>
                </div>
            )}
        </header>
    );
}
