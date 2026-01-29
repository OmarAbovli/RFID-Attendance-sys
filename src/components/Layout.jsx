import React from 'react';
import { Users, ClipboardCheck, GraduationCap, Settings, LayoutDashboard } from 'lucide-react';

const SidebarItem = ({ icon: Icon, label, active, onClick }) => (
    <button
        onClick={onClick}
        className={`flex items-center w-full p-4 space-x-3 transition-colors ${active ? 'bg-primary text-white' : 'text-slate-400 hover:bg-slate-800 hover:text-white'
            }`}
    >
        <Icon size={20} />
        <span className="font-medium text-lg">{label}</span>
    </button>
);

export default function Layout({ children, activeTab, setTab }) {
    const menuItems = [
        { id: 'dashboard', label: 'الرئيسية', icon: LayoutDashboard },
        { id: 'attendance', label: 'تسجيل الحضور', icon: ClipboardCheck },
        { id: 'students', label: 'إدارة الطلاب', icon: Users },
        { id: 'exams', label: 'الاختبارات والدرجات', icon: GraduationCap },
        { id: 'settings', label: 'الإعدادات', icon: Settings },
    ];

    return (
        <div className="flex h-screen bg-secondary text-white overflow-hidden font-sans" dir="rtl">
            {/* Sidebar */}
            <div className="w-64 bg-slate-900 flex flex-col border-l border-slate-800">
                <div className="p-6">
                    <h1 className="text-2xl font-bold text-white flex items-center gap-2">
                        <GraduationCap className="text-primary" size={32} />
                        مركز اللغات
                    </h1>
                </div>
                <nav className="flex-1 mt-4">
                    {menuItems.map((item) => (
                        <SidebarItem
                            key={item.id}
                            icon={item.icon}
                            label={item.label}
                            active={activeTab === item.id}
                            onClick={() => setTab(item.id)}
                        />
                    ))}
                </nav>
                <div className="p-4 border-t border-slate-800">
                    <div className="flex items-center gap-2 text-slate-400 text-sm">
                        <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></div>
                        النظام يعمل (متصل)
                    </div>
                </div>
            </div>

            {/* Main Content */}
            <main className="flex-1 overflow-y-auto p-8">
                {children}
            </main>
        </div>
    );
}
