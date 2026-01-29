import React, { useState, useEffect } from 'react';
import { GraduationCap, Plus, Save, ChevronRight, Search, ClipboardList } from 'lucide-react';

export default function Grades() {
    const [exams, setExams] = useState([]);
    const [selectedExam, setSelectedExam] = useState(null);
    const [studentsGrades, setStudentsGrades] = useState([]);
    const [showAddExam, setShowAddExam] = useState(false);
    const [newExam, setNewExam] = useState({ name: '', date: new Date().toISOString().split('T')[0], max_score: 100 });
    const [searchTerm, setSearchTerm] = useState('');

    useEffect(() => {
        loadExams();
    }, []);

    const loadExams = async () => {
        const data = await window.electronAPI.getExams();
        setExams(data);
    };

    const loadGrades = async (exam) => {
        setSelectedExam(exam);
        const data = await window.electronAPI.getGrades(exam.id);
        setStudentsGrades(data);
    };

    const handleAddExam = async (e) => {
        e.preventDefault();
        const res = await window.electronAPI.addExam(newExam);
        if (res.success) {
            setNewExam({ name: '', date: new Date().toISOString().split('T')[0], max_score: 100 });
            setShowAddExam(false);
            loadExams();
        } else {
            alert('حدث خطأ أثناء حفظ الاختبار: ' + res.error);
        }
    };

    const handleSaveGrade = async (student, score) => {
        const res = await window.electronAPI.saveGrade({
            studentId: student.student_id,
            examId: selectedExam.id,
            score: score,
            studentName: student.name,
            parentPhone: student.parent_phone || '', // Need to ensure student data includes this
            examName: selectedExam.name
        });
        if (res.success) {
            // Refresh local state if needed
            const updated = studentsGrades.map(s => s.student_id === student.student_id ? { ...s, score } : s);
            setStudentsGrades(updated);
        }
    };

    const filteredGrades = studentsGrades.filter(s =>
        s.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        s.code.includes(searchTerm)
    );

    return (
        <div className="space-y-6 animate-in fade-in duration-500" dir="rtl">
            {!selectedExam ? (
                <div className="space-y-6">
                    <div className="flex justify-between items-center">
                        <h2 className="text-3xl font-bold font-arabic text-white flex items-center gap-3">
                            <GraduationCap className="text-primary" size={36} />
                            إدارة الاختبارات
                        </h2>
                        <button
                            onClick={() => setShowAddExam(true)}
                            className="bg-primary hover:bg-primary-dark text-white px-6 py-2 rounded-xl flex items-center gap-2 transition-all shadow-lg font-arabic font-bold"
                        >
                            <Plus size={20} />
                            إضافة اختبار جديد
                        </button>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {exams.map((exam) => (
                            <button
                                key={exam.id}
                                onClick={() => loadGrades(exam)}
                                className="bg-slate-900 border border-slate-700 p-6 rounded-2xl text-right hover:border-primary transition-all group shadow-lg"
                            >
                                <div className="flex justify-between items-start mb-4">
                                    <div className="bg-primary/10 p-3 rounded-xl text-primary group-hover:bg-primary group-hover:text-white transition-all">
                                        <ClipboardList size={24} />
                                    </div>
                                    <span className="text-slate-500 font-mono text-sm">{exam.date}</span>
                                </div>
                                <h3 className="text-xl font-bold mb-2 font-arabic">{exam.name}</h3>
                                <p className="text-slate-400 font-arabic">الدرجة النهائية: <span className="text-white font-bold">{exam.max_score}</span></p>
                                <div className="mt-6 flex items-center justify-end text-primary font-bold font-arabic gap-1">
                                    عرض ورصد الدرجات
                                    <ChevronRight size={18} />
                                </div>
                            </button>
                        ))}
                        {exams.length === 0 && (
                            <div className="col-span-full p-20 text-center border-2 border-dashed border-slate-800 rounded-3xl text-slate-500">
                                لا توجد اختبارات مضافة حالياً
                            </div>
                        )}
                    </div>
                </div>
            ) : (
                <div className="space-y-6">
                    <div className="flex items-center gap-4">
                        <button
                            onClick={() => setSelectedExam(null)}
                            className="bg-slate-800 hover:bg-slate-700 text-white p-2 rounded-xl"
                        >
                            <ChevronRight size={24} />
                        </button>
                        <div>
                            <h2 className="text-3xl font-bold font-arabic">{selectedExam.name}</h2>
                            <p className="text-slate-400 font-arabic">رصد درجات الطلاب - الدرجة النهائية: {selectedExam.max_score}</p>
                        </div>
                    </div>

                    <div className="relative">
                        <Search className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-500" size={20} />
                        <input
                            type="text"
                            placeholder="ابحث عن طالب لادخال درجته..."
                            className="w-full bg-slate-900 border border-slate-700 rounded-2xl py-4 pr-12 pl-4 outline-none focus:border-primary transition-all"
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                        />
                    </div>

                    <div className="bg-slate-900 border border-slate-700 rounded-2xl overflow-hidden shadow-2xl">
                        <table className="w-full text-right">
                            <thead>
                                <tr className="bg-slate-800 text-slate-300">
                                    <th className="p-4 font-arabic">الكود</th>
                                    <th className="p-4 font-arabic">اسم الطالب</th>
                                    <th className="p-4 font-arabic w-48">الدرجة</th>
                                    <th className="p-4 text-center font-arabic">الحالة</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-800">
                                {filteredGrades.map((s) => (
                                    <tr key={s.student_id} className="hover:bg-slate-800/40 transition-colors">
                                        <td className="p-4 font-mono text-slate-400">{s.code}</td>
                                        <td className="p-4 font-bold">{s.name}</td>
                                        <td className="p-4">
                                            <div className="flex items-center gap-3">
                                                <input
                                                    type="number"
                                                    className="w-24 bg-slate-800 border border-slate-700 rounded-lg p-2 text-center text-primary font-bold outline-none focus:border-primary"
                                                    value={s.score || ''}
                                                    max={selectedExam.max_score}
                                                    onChange={(e) => {
                                                        const val = parseInt(e.target.value);
                                                        const updated = studentsGrades.map(sg => sg.student_id === s.student_id ? { ...sg, score: val } : sg);
                                                        setStudentsGrades(updated);
                                                    }}
                                                />
                                                <button
                                                    onClick={() => handleSaveGrade(s, s.score)}
                                                    className="bg-primary/10 hover:bg-primary p-2 rounded-lg text-primary hover:text-white transition-all shadow-sm"
                                                    title="حفظ وإرسال واتساب"
                                                >
                                                    <Save size={18} />
                                                </button>
                                            </div>
                                        </td>
                                        <td className="p-4 text-center font-arabic">
                                            {s.score !== null ? (
                                                <span className="text-green-500 bg-green-500/10 px-3 py-1 rounded-full text-xs font-bold">تم الرصد</span>
                                            ) : (
                                                <span className="text-orange-500 bg-orange-500/10 px-3 py-1 rounded-full text-xs font-bold">معلق</span>
                                            )}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}

            {/* Add Exam Modal */}
            {showAddExam && (
                <div className="fixed inset-0 bg-black/70 flex items-center justify-center p-4 z-50 backdrop-blur-md">
                    <div className="bg-slate-900 border border-slate-700 rounded-3xl w-full max-w-md overflow-hidden shadow-2xl animate-in zoom-in duration-300">
                        <div className="p-6 border-b border-slate-800 bg-slate-800/50">
                            <h3 className="text-2xl font-bold font-arabic">إضافة اختبار جديد</h3>
                        </div>
                        <form onSubmit={handleAddExam} className="p-8 space-y-6">
                            <div className="space-y-2">
                                <label className="block text-sm font-bold text-slate-400 mr-1 font-arabic">اسم الاختبار</label>
                                <input
                                    required
                                    className="w-full bg-slate-800 border border-slate-700 rounded-xl py-3 px-4 outline-none focus:border-primary"
                                    value={newExam.name}
                                    onChange={(e) => setNewExam({ ...newExam, name: e.target.value })}
                                />
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <div className="space-y-2">
                                    <label className="block text-sm font-bold text-slate-400 mr-1 font-arabic">التاريخ</label>
                                    <input
                                        type="date"
                                        required
                                        className="w-full bg-slate-800 border border-slate-700 rounded-xl py-3 px-4 outline-none focus:border-primary"
                                        value={newExam.date}
                                        onChange={(e) => setNewExam({ ...newExam, date: e.target.value })}
                                    />
                                </div>
                                <div className="space-y-2">
                                    <label className="block text-sm font-bold text-slate-400 mr-1 font-arabic">الدرجة النهائية</label>
                                    <input
                                        type="number"
                                        required
                                        className="w-full bg-slate-800 border border-slate-700 rounded-xl py-3 px-4 outline-none focus:border-primary"
                                        value={newExam.max_score}
                                        onChange={(e) => setNewExam({ ...newExam, max_score: parseInt(e.target.value) })}
                                    />
                                </div>
                            </div>
                            <div className="flex gap-4 pt-4">
                                <button
                                    type="submit"
                                    className="flex-1 bg-primary hover:bg-primary-dark text-white py-4 rounded-2xl font-bold font-arabic transition-all shadow-lg shadow-primary/20"
                                >
                                    حفظ الاختبار
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setShowAddExam(false)}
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
