import React, { useState, useEffect } from 'react';
import { UserPlus, Search, Trash2, Edit2, X, Filter, Users, Eye, Calendar, Award, Phone, Hash, ChevronLeft, FileText, Send, CheckCircle } from 'lucide-react';

export default function Students() {
    const [students, setStudents] = useState([]);
    const [groups, setGroups] = useState([]);
    const [showModal, setShowModal] = useState(false);
    const [showProfile, setShowProfile] = useState(false);
    const [showReportModal, setShowReportModal] = useState(false);
    const [editingStudent, setEditingStudent] = useState(null);
    const [selectedProfile, setSelectedProfile] = useState(null);
    const [searchTerm, setSearchTerm] = useState('');
    const [absenceFilter, setAbsenceFilter] = useState(0);
    const [groupFilter, setGroupFilter] = useState('all');
    const [customDays, setCustomDays] = useState('');

    // Reporting State
    const [reportData, setReportData] = useState([]);
    const [reportFilter, setReportFilter] = useState('all'); // all, 0, 1, 2, 3
    const [selectedForReport, setSelectedForReport] = useState([]); // IDs
    const [sendingReport, setSendingReport] = useState(false);
    const [reportGroupFilter, setReportGroupFilter] = useState('all');

    const [formData, setFormData] = useState({
        code: '',
        name: '',
        group_name: '',
        parent_phone: '',
        rfid_id: ''
    });

    useEffect(() => {
        loadData();
    }, [absenceFilter]);

    useEffect(() => {
        fetchGroups();
    }, []);

    const fetchGroups = async () => {
        try {
            const groupData = await window.electronAPI.getGroups();
            setGroups(groupData || []);
        } catch (err) {
            console.error("Failed to fetch groups", err);
        }
    };

    const loadData = async () => {
        try {
            let data;
            if (absenceFilter > 0) {
                data = await window.electronAPI.getAbsentStudents(absenceFilter);
            } else {
                data = await window.electronAPI.getStudents();
            }
            setStudents(data || []);
            fetchGroups();
        } catch (err) {
            console.error("Failed to load data", err);
        }
    };

    const handleCustomDaysChange = (val) => {
        setCustomDays(val);
        const days = parseInt(val);
        if (!isNaN(days) && days >= 0) {
            setAbsenceFilter(days);
        } else if (val === '') {
            setAbsenceFilter(0);
        }
    };

    const openAddModal = () => {
        setEditingStudent(null);
        setFormData({ code: '', name: '', group_name: '', parent_phone: '', rfid_id: '' });
        setShowModal(true);
    };

    const openEditModal = (student) => {
        setEditingStudent(student);
        setFormData({
            code: student.code,
            name: student.name,
            group_name: student.group_name || '',
            parent_phone: student.parent_phone,
            rfid_id: student.rfid_id
        });
        setShowModal(true);
    };

    const openProfile = async (id) => {
        const details = await window.electronAPI.getStudentDetails(id);
        setSelectedProfile(details);
        setShowProfile(true);
    };

    // Report Logic
    const openReportModal = async () => {
        try {
            const data = await window.electronAPI.getWeeklyAnalytics();
            setReportData(data);
            // By default select none? Or strictly filter first?
            setSelectedForReport([]);
            setShowReportModal(true);
        } catch (err) {
            alert("فشل تحميل البيانات");
        }
    };

    const getFilteredReportData = () => {
        return reportData.filter(student => {
            const matchesGroup = reportGroupFilter === 'all' || student.group_name === reportGroupFilter;
            const count = student.attendanceCount;
            let matchesCount = true;

            if (reportFilter === '0') matchesCount = count === 0;
            else if (reportFilter === '1') matchesCount = count === 1;
            else if (reportFilter === '2') matchesCount = count === 2;
            else if (reportFilter === '3') matchesCount = count >= 3;

            return matchesGroup && matchesCount;
        });
    };

    const handleSelectAllReport = (e) => {
        if (e.target.checked) {
            const allIds = getFilteredReportData().map(s => s.id);
            setSelectedForReport(allIds);
        } else {
            setSelectedForReport([]);
        }
    };

    const toggleReportSelection = (id) => {
        if (selectedForReport.includes(id)) {
            setSelectedForReport(selectedForReport.filter(sid => sid !== id));
        } else {
            setSelectedForReport([...selectedForReport, id]);
        }
    };

    const sendReports = async () => {
        if (selectedForReport.length === 0) return;
        if (!window.confirm(`هل أنت متأكد من إرسال التقرير لـ ${selectedForReport.length} طالب؟`)) return;

        setSendingReport(true);
        const targets = reportData.filter(s => selectedForReport.includes(s.id));

        const res = await window.electronAPI.sendWeeklyReport(targets);
        setSendingReport(false);

        if (res.success) {
            alert(`تم إرسال ${res.count} رسالة بنجاح!`);
            setShowReportModal(false);
        } else {
            alert("حدث خطأ أثناء الإرسال: " + res.error);
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        let res;
        if (editingStudent) {
            res = await window.electronAPI.updateStudent({ ...formData, id: editingStudent.id });
        } else {
            res = await window.electronAPI.addStudent(formData);
        }

        if (res.success) {
            setShowModal(false);
            loadData();
        } else {
            alert('حدث خطأ: ' + res.error);
        }
    };

    const handleDelete = async (id) => {
        if (window.confirm('هل أنت متأكد من حذف هذا الطالب؟ سيتم حذف جميع سجلات الحضور والدرجات أيضاً.')) {
            await window.electronAPI.deleteStudent(id);
            loadData();
        }
    };

    const filteredStudents = students.filter(s => {
        const matchesSearch = s.name.toLowerCase().includes(searchTerm.toLowerCase()) || s.code.includes(searchTerm);
        const matchesGroup = groupFilter === 'all' || s.group_name === groupFilter;
        return matchesSearch && matchesGroup;
    });

    return (
        <div className="space-y-6 animate-in fade-in duration-500">
            <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4">
                <h2 className="text-3xl font-bold font-arabic">إدارة الطلاب</h2>

                <div className="flex flex-wrap gap-3 w-full lg:w-auto">
                    {/* Custom Days Filter */}
                    <div className="flex items-center gap-2 bg-slate-900 border border-slate-700 rounded-xl px-4 py-2 flex-1 lg:flex-none" dir="rtl">
                        <Filter size={18} className="text-slate-400" />
                        <span className="text-slate-400 text-sm font-arabic ml-1">غائب منذ:</span>
                        <input
                            type="number"
                            placeholder="0"
                            className="bg-slate-800 text-white outline-none w-16 text-center rounded-lg py-1 text-sm border border-slate-700"
                            value={customDays}
                            onChange={(e) => handleCustomDaysChange(e.target.value)}
                        />
                        <span className="text-slate-400 text-sm font-arabic mr-1">يوم</span>
                    </div>

                    <button
                        onClick={openReportModal}
                        className="bg-slate-800 hover:bg-slate-700 text-white px-4 py-2 rounded-xl flex items-center gap-2 transition-all border border-slate-700 font-arabic"
                    >
                        <FileText size={18} />
                        التقرير الأسبوعي
                    </button>

                    {/* Group Filter */}
                    <div className="flex items-center gap-2 bg-slate-900 border border-slate-700 rounded-xl px-4 py-2 flex-1 lg:flex-none">
                        <Users size={18} className="text-slate-400" />
                        <select
                            className="bg-transparent text-white outline-none font-arabic text-sm cursor-pointer min-w-[100px]"
                            value={groupFilter}
                            onChange={(e) => setGroupFilter(e.target.value)}
                        >
                            <option value="all" className="bg-slate-900 text-right">كل المجموعات</option>
                            {groups.map(g => (
                                <option key={g} value={g} className="bg-slate-900 text-right">
                                    {g}
                                </option>
                            ))}
                        </select>
                    </div>

                    <button
                        onClick={openAddModal}
                        className="bg-primary hover:bg-primary-dark text-white px-6 py-2 rounded-xl flex items-center gap-2 transition-all shadow-lg hover:shadow-primary/20 flex-1 lg:flex-none justify-center"
                    >
                        <UserPlus size={20} />
                        <span className="font-arabic font-bold">إضافة طالب</span>
                    </button>
                </div>
            </div>

            <div className="relative group shadow-2xl rounded-2xl overflow-hidden">
                <span className="absolute inset-y-0 right-0 flex items-center pr-4 text-slate-400 group-focus-within:text-primary transition-colors">
                    <Search size={22} />
                </span>
                <input
                    type="text"
                    placeholder="ابحث بالاسم أو الكود..."
                    className="w-full bg-slate-900 border-none rounded-2xl py-5 pr-14 pl-4 focus:ring-2 focus:ring-primary/50 outline-none transition-all text-lg text-right"
                    dir="rtl"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                />
            </div>

            <div className="bg-slate-900 border border-slate-700 rounded-3xl overflow-hidden shadow-2xl">
                <div className="overflow-x-auto">
                    <table className="w-full text-right" dir="rtl">
                        <thead>
                            <tr className="bg-slate-800/80 text-slate-300 border-b border-slate-700">
                                <th className="p-5 font-arabic">كود الطالب</th>
                                <th className="p-5 font-arabic">الاسم</th>
                                <th className="p-5 font-arabic">المجموعة</th>
                                <th className="p-5 font-arabic">رقم ولي الأمر</th>
                                <th className="p-5 text-center font-arabic">الإجراءات</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-800">
                            {filteredStudents.map((s) => (
                                <tr key={s.id} className="hover:bg-slate-800/40 transition-all group border-b border-slate-800 last:border-0 text-slate-100">
                                    <td className="p-5 font-mono text-primary font-bold text-lg">{s.code}</td>
                                    <td className="p-5 font-bold cursor-pointer hover:text-primary transition-colors" onClick={() => openProfile(s.id)}>
                                        {s.name}
                                    </td>
                                    <td className="p-5 text-slate-400">
                                        <span className="bg-slate-800 px-3 py-1 rounded-full text-sm">
                                            {s.group_name || 'بدون مجموعة'}
                                        </span>
                                    </td>
                                    <td className="p-5 text-slate-300 font-mono">{s.parent_phone}</td>
                                    <td className="p-5">
                                        <div className="flex justify-center gap-3">
                                            <button
                                                onClick={() => openProfile(s.id)}
                                                className="p-2.5 text-green-400 hover:bg-green-400/10 rounded-xl transition-all"
                                                title="عرض الملف الشخصي"
                                            >
                                                <Eye size={20} />
                                            </button>
                                            <button
                                                onClick={() => openEditModal(s)}
                                                className="p-2.5 text-blue-400 hover:bg-blue-400/10 rounded-xl transition-all"
                                                title="تعديل"
                                            >
                                                <Edit2 size={20} />
                                            </button>
                                            <button
                                                onClick={() => handleDelete(s.id)}
                                                className="p-2.5 text-red-500 hover:bg-red-500/10 rounded-xl transition-all"
                                                title="حذف"
                                            >
                                                <Trash2 size={20} />
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
                {filteredStudents.length === 0 && (
                    <div className="p-20 text-center text-slate-500 flex flex-col items-center gap-4">
                        <Search size={48} className="opacity-10" />
                        <p className="font-arabic text-xl opacity-50">لا يوجد طلاب مطابقين للبحث أو الفلترة</p>
                    </div>
                )}
            </div>

            {/* Weekly Report Modal */}
            {showReportModal && (
                <div className="fixed inset-0 bg-black/80 flex items-center justify-center p-4 z-50 backdrop-blur-xl">
                    <div className="bg-slate-900 border border-slate-700 rounded-[32px] w-full max-w-6xl h-[90vh] overflow-hidden shadow-2xl animate-in zoom-in duration-300 flex flex-col">
                        <div className="p-6 border-b border-slate-800 bg-slate-800/30 flex justify-between items-center">
                            <div className="flex items-center gap-4">
                                <div className="bg-primary/20 p-3 rounded-xl text-primary">
                                    <FileText size={24} />
                                </div>
                                <div>
                                    <h3 className="text-2xl font-bold font-arabic">التقرير الأسبوعي</h3>
                                    <p className="text-slate-400 text-sm font-arabic">استعراض وإرسال تقارير الحضور</p>
                                </div>
                            </div>
                            <button onClick={() => setShowReportModal(false)} className="bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white p-2 rounded-xl transition-all">
                                <X size={24} />
                            </button>
                        </div>

                        <div className="p-6 border-b border-slate-800 flex flex-wrap gap-4 items-center bg-slate-800/20" dir="rtl">
                            <select
                                className="bg-slate-800 border border-slate-700 text-white rounded-xl px-4 py-2 font-arabic outline-none"
                                value={reportGroupFilter}
                                onChange={(e) => setReportGroupFilter(e.target.value)}
                            >
                                <option value="all">كل المجموعات</option>
                                {groups.map(g => <option key={g} value={g}>{g}</option>)}
                            </select>

                            <select
                                className="bg-slate-800 border border-slate-700 text-white rounded-xl px-4 py-2 font-arabic outline-none"
                                value={reportFilter}
                                onChange={(e) => setReportFilter(e.target.value)}
                            >
                                <option value="all">عرض الكل</option>
                                <option value="0">لم يحضروا نهائياً (0 أيام)</option>
                                <option value="1">حضروا يوماً واحداً</option>
                                <option value="2">حضروا يومين</option>
                                <option value="3">حضروا 3 أيام فأكثر</option>
                            </select>

                            <div className="flex-1"></div>
                            <div className="text-slate-400 text-sm font-arabic">
                                تم تحديد <span className="text-primary font-bold mx-1">{selectedForReport.length}</span> طالب
                            </div>
                        </div>

                        <div className="flex-1 overflow-auto custom-scrollbar">
                            <table className="w-full text-right" dir="rtl">
                                <thead className="sticky top-0 bg-slate-900 z-10 shadow-sm">
                                    <tr className="text-slate-400 border-b border-slate-800">
                                        <th className="p-4 w-12 text-center">
                                            <input
                                                type="checkbox"
                                                className="w-5 h-5 rounded border-slate-600 bg-slate-800 accent-primary cursor-pointer"
                                                onChange={handleSelectAllReport}
                                                checked={getFilteredReportData().length > 0 && selectedForReport.length === getFilteredReportData().length}
                                            />
                                        </th>
                                        <th className="p-4 font-arabic">الطالب</th>
                                        <th className="p-4 font-arabic">المجموعة</th>
                                        <th className="p-4 font-arabic">عدد الأيام</th>
                                        <th className="p-4 font-arabic">الأيام التي حضرها</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-800">
                                    {getFilteredReportData().map(student => (
                                        <tr key={student.id} className={`hover:bg-slate-800/40 transition-colors ${selectedForReport.includes(student.id) ? 'bg-primary/5' : ''}`}>
                                            <td className="p-4 text-center">
                                                <input
                                                    type="checkbox"
                                                    className="w-5 h-5 rounded border-slate-600 bg-slate-800 accent-primary cursor-pointer"
                                                    checked={selectedForReport.includes(student.id)}
                                                    onChange={() => toggleReportSelection(student.id)}
                                                />
                                            </td>
                                            <td className="p-4 font-bold text-slate-200">{student.name}</td>
                                            <td className="p-4 text-slate-400 text-sm">{student.group_name}</td>
                                            <td className="p-4">
                                                <span className={`px-3 py-1 rounded-lg text-sm font-bold ${student.attendanceCount === 0 ? 'bg-red-500/10 text-red-500' :
                                                        student.attendanceCount >= 3 ? 'bg-green-500/10 text-green-500' :
                                                            'bg-yellow-500/10 text-yellow-500'
                                                    }`}>
                                                    {student.attendanceCount} أيام
                                                </span>
                                            </td>
                                            <td className="p-4 text-slate-300 text-sm">
                                                {student.attendedDays.length > 0 ? student.attendedDays.join('، ') : '-'}
                                            </td>
                                        </tr>
                                    ))}
                                    {getFilteredReportData().length === 0 && (
                                        <tr>
                                            <td colSpan="5" className="p-10 text-center text-slate-500 font-arabic">لا توجد بيانات مطابقة للفلتر</td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>
                        </div>

                        <div className="p-6 border-t border-slate-800 bg-slate-800/30 flex justify-between items-center" dir="rtl">
                            <div className="text-sm text-slate-400 font-arabic">
                                * سيتم إرسال رسالة واتساب لكل ولي أمر توضح أيام حضور الطالب بالتفصيل.
                            </div>
                            <button
                                onClick={sendReports}
                                disabled={selectedForReport.length === 0 || sendingReport}
                                className={`flex items-center gap-2 px-8 py-3 rounded-xl font-bold font-arabic transition-all shadow-lg ${selectedForReport.length === 0 || sendingReport
                                        ? 'bg-slate-700 text-slate-400 cursor-not-allowed'
                                        : 'bg-green-600 hover:bg-green-500 text-white hover:shadow-green-600/20'
                                    }`}
                            >
                                {sendingReport ? (
                                    <>جار الإرسال...</>
                                ) : (
                                    <>
                                        <Send size={20} />
                                        إرسال التقارير ({selectedForReport.length})
                                    </>
                                )}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Student Profile Modal */}
            {showProfile && selectedProfile && (
                <div className="fixed inset-0 bg-black/80 flex items-center justify-center p-4 z-50 backdrop-blur-xl">
                    <div className="bg-slate-900 border border-slate-700 rounded-[32px] w-full max-w-5xl h-[85vh] overflow-hidden shadow-2xl animate-in zoom-in duration-300 flex flex-col">
                        <div className="p-8 border-b border-slate-800 bg-slate-800/30 flex justify-between items-center">
                            <div className="flex items-center gap-4">
                                <div className="bg-primary/20 p-4 rounded-2xl text-primary">
                                    <Eye size={32} />
                                </div>
                                <div>
                                    <h3 className="text-3xl font-bold font-arabic">{selectedProfile.student.name}</h3>
                                    <p className="text-slate-400 flex items-center gap-2">
                                        <span className="font-mono text-primary font-bold">#{selectedProfile.student.code}</span>
                                        <span className="opacity-20">|</span>
                                        <span className="font-arabic">{selectedProfile.student.group_name || 'بدون مجموعة'}</span>
                                    </p>
                                </div>
                            </div>
                            <button onClick={() => setShowProfile(false)} className="bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white p-3 rounded-2xl transition-all">
                                <X size={28} />
                            </button>
                        </div>

                        <div className="flex-1 overflow-y-auto p-8 custom-scrollbar">
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                                {/* Stats Sidebar */}
                                <div className="space-y-6">
                                    <div className="bg-slate-800/50 border border-slate-700 p-6 rounded-3xl">
                                        <h4 className="text-slate-400 text-sm font-bold mb-4 font-arabic">نظرة عامة</h4>
                                        <div className="space-y-4">
                                            <div className="flex items-center justify-between">
                                                <div className="flex items-center gap-2 text-slate-300">
                                                    <Calendar size={18} className="text-primary" />
                                                    <span className="font-arabic">أيام الغياب:</span>
                                                </div>
                                                <span className={`font-bold ${selectedProfile.daysAbsent > 3 ? 'text-red-500' : 'text-green-500'}`}>
                                                    {selectedProfile.daysAbsent} يوم
                                                </span>
                                            </div>
                                            <div className="flex items-center justify-between">
                                                <div className="flex items-center gap-2 text-slate-300">
                                                    <Award size={18} className="text-yellow-500" />
                                                    <span className="font-arabic">إجمالي الاختبارات:</span>
                                                </div>
                                                <span className="font-bold text-white">{selectedProfile.grades.length}</span>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="bg-slate-800/50 border border-slate-700 p-6 rounded-3xl">
                                        <h4 className="text-slate-400 text-sm font-bold mb-4 font-arabic">معلومات التواصل</h4>
                                        <div className="space-y-4">
                                            <div className="flex items-center gap-3 text-slate-300">
                                                <Phone size={18} className="text-primary" />
                                                <span className="font-mono">{selectedProfile.student.parent_phone}</span>
                                            </div>
                                            <div className="flex items-center gap-3 text-slate-300">
                                                <Hash size={18} className="text-primary" />
                                                <span className="text-xs font-mono opacity-50">{selectedProfile.student.rfid_id}</span>
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                {/* Main Content Areas */}
                                <div className="md:col-span-2 space-y-8" dir="rtl">
                                    {/* Attendance Log */}
                                    <div className="space-y-4">
                                        <h4 className="text-xl font-bold font-arabic flex items-center gap-2">
                                            سجل الحضور الأخير
                                            <span className="text-xs bg-primary/20 text-primary px-3 py-1 rounded-full">{selectedProfile.attendance.length}</span>
                                        </h4>
                                        <div className="bg-slate-800/30 border border-slate-700 rounded-2xl overflow-hidden">
                                            <table className="w-full text-right">
                                                <thead>
                                                    <tr className="bg-slate-800/60 text-slate-400 text-sm border-b border-slate-700">
                                                        <th className="p-4 font-arabic">التاريخ</th>
                                                        <th className="p-4 font-arabic">الوقت</th>
                                                        <th className="p-4 font-arabic">الحالة</th>
                                                    </tr>
                                                </thead>
                                                <tbody className="divide-y divide-slate-800">
                                                    {selectedProfile.attendance.slice(0, 10).map((a) => (
                                                        <tr key={a.id} className="text-sm">
                                                            <td className="p-4 text-slate-200">{a.date}</td>
                                                            <td className="p-4 text-slate-400 font-mono">{a.time}</td>
                                                            <td className="p-4">
                                                                <span className="bg-green-500/10 text-green-500 px-2 py-0.5 rounded-lg text-xs">حاضر</span>
                                                            </td>
                                                        </tr>
                                                    ))}
                                                    {selectedProfile.attendance.length === 0 && (
                                                        <tr><td colSpan="3" className="p-10 text-center text-slate-500 font-arabic">لم يتم تسجيل حضور</td></tr>
                                                    )}
                                                </tbody>
                                            </table>
                                        </div>
                                    </div>

                                    {/* Grades Log */}
                                    <div className="space-y-4">
                                        <h4 className="text-xl font-bold font-arabic flex items-center gap-2">
                                            سجل الدرجات
                                            <span className="text-xs bg-yellow-500/20 text-yellow-500 px-3 py-1 rounded-full">{selectedProfile.grades.length}</span>
                                        </h4>
                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                            {selectedProfile.grades.map((g) => (
                                                <div key={g.id} className="bg-slate-800/50 border border-slate-700 p-5 rounded-2xl flex justify-between items-center group hover:border-primary transition-all">
                                                    <div>
                                                        <p className="font-bold font-arabic text-slate-100">{g.examName}</p>
                                                        <p className="text-xs text-slate-500 font-mono">{g.examDate}</p>
                                                    </div>
                                                    <div className="text-center">
                                                        <p className={`text-2xl font-bold ${g.score / g.max_score >= 0.5 ? 'text-primary' : 'text-red-500'}`}>
                                                            {g.score}
                                                        </p>
                                                        <p className="text-[10px] text-slate-500 uppercase font-bold">من {g.max_score}</p>
                                                    </div>
                                                </div>
                                            ))}
                                            {selectedProfile.grades.length === 0 && (
                                                <div className="col-span-full p-10 text-center text-slate-500 border border-dashed border-slate-800 rounded-2xl font-arabic">لا توجد درجات مسجلة</div>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Edit/Add Modal */}
            {showModal && (
                <div className="fixed inset-0 bg-black/60 flex items-center justify-center p-4 z-50 backdrop-blur-md">
                    <div className="bg-slate-900 border border-slate-700 rounded-3xl w-full max-w-xl overflow-hidden shadow-2xl animate-in zoom-in duration-300">
                        <div className="p-6 border-b border-slate-800 bg-slate-800/50 flex justify-between items-center">
                            <h3 className="text-2xl font-bold font-arabic">
                                {editingStudent ? 'تعديل بيانات الطالب' : 'إضافة طالب جديد'}
                            </h3>
                            <button onClick={() => setShowModal(false)} className="text-slate-400 hover:text-white p-2">
                                <X size={24} />
                            </button>
                        </div>
                        <form onSubmit={handleSubmit} className="p-8 space-y-6">
                            <div className="grid grid-cols-2 gap-6" dir="rtl">
                                <div className="space-y-2">
                                    <label className="block text-sm font-bold text-slate-400 mr-1 font-arabic">كود الطالب</label>
                                    <input
                                        required
                                        placeholder="مثال: 1001"
                                        className="w-full bg-slate-800/50 border border-slate-700 rounded-xl py-4 px-4 outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-all text-right"
                                        value={formData.code}
                                        onChange={(e) => setFormData({ ...formData, code: e.target.value })}
                                    />
                                </div>
                                <div className="space-y-2">
                                    <label className="block text-sm font-bold text-slate-400 mr-1 font-arabic">الاسم بالكامل</label>
                                    <input
                                        required
                                        placeholder="اسم الطالب"
                                        className="w-full bg-slate-800/50 border border-slate-700 rounded-xl py-4 px-4 outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-all text-right"
                                        value={formData.name}
                                        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                    />
                                </div>
                            </div>
                            <div className="space-y-2" dir="rtl">
                                <label className="block text-sm font-bold text-slate-400 mr-1 font-arabic">المجموعة</label>
                                <input
                                    placeholder="مثال: Group A"
                                    className="w-full bg-slate-800/50 border border-slate-700 rounded-xl py-4 px-4 outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-all text-right"
                                    value={formData.group_name}
                                    onChange={(e) => setFormData({ ...formData, group_name: e.target.value })}
                                />
                            </div>
                            <div className="space-y-2" dir="rtl">
                                <label className="block text-sm font-bold text-slate-400 mr-1 font-arabic">رقم ولي الأمر (واتساب)</label>
                                <input
                                    required
                                    placeholder="+20123456789"
                                    className="w-full bg-slate-800/50 border border-slate-700 rounded-xl py-4 px-4 outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-all text-right font-mono"
                                    value={formData.parent_phone}
                                    onChange={(e) => setFormData({ ...formData, parent_phone: e.target.value })}
                                />
                            </div>
                            <div className="space-y-2" dir="rtl">
                                <label className="block text-sm font-bold text-slate-400 mr-1 font-arabic">RFID ID</label>
                                <input
                                    required
                                    placeholder="سيظهر الكود هنا عند القراءة"
                                    className="w-full bg-slate-800/50 border border-slate-700 rounded-xl py-4 px-4 outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-all text-right font-mono text-primary font-bold"
                                    value={formData.rfid_id}
                                    onChange={(e) => setFormData({ ...formData, rfid_id: e.target.value })}
                                />
                            </div>
                            <div className="flex gap-4 pt-4">
                                <button
                                    type="submit"
                                    className="flex-1 bg-primary hover:bg-primary-dark text-white py-4 rounded-2xl font-bold font-arabic transition-all shadow-lg hover:shadow-primary/30"
                                >
                                    {editingStudent ? 'تحديث البيانات' : 'حفظ الطالب'}
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setShowModal(false)}
                                    className="flex-1 bg-slate-800 hover:bg-slate-700 text-white py-4 rounded-2xl font-bold font-arabic transition-all"
                                >
                                    إلغاء
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}
