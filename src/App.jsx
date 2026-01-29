import { useState, useEffect } from 'react';
import Layout from './components/Layout';
import Attendance from './pages/Attendance';
import Students from './pages/Students';
import Settings from './pages/Settings';
import Grades from './pages/Grades'; // placeholder or implement next

function App() {
  const [activeTab, setActiveTab] = useState('attendance');
  const [stats, setStats] = useState({ students: 0, attendanceToday: 0 });

  useEffect(() => {
    // Initial data load for dashboard
    const loadStats = async () => {
      const students = await window.electronAPI.getStudents();
      const attendance = await window.electronAPI.getAttendance();
      const today = new Date().toISOString().split('T')[0];
      const todayAttendance = attendance.filter(a => a.date === today).length;

      setStats({
        students: students.length,
        attendanceToday: todayAttendance
      });
    };
    loadStats();
  }, [activeTab]);

  const renderContent = () => {
    switch (activeTab) {
      case 'dashboard':
        return (
          <div className="space-y-6">
            <h2 className="text-3xl font-bold">لوحة التحكم</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <StatCard title="الطلاب" value={stats.students} color="bg-primary" />
              <StatCard title="حضور اليوم" value={stats.attendanceToday} color="bg-green-600" />
              <StatCard title="الرسائل" value="متصل" color="bg-indigo-600" />
            </div>
          </div>
        );
      case 'attendance':
        return <Attendance />;
      case 'students':
        return <Students />;
      case 'exams':
        return <Grades />;
      case 'settings':
        return <Settings />;
      default:
        return <Attendance />;
    }
  };

  return (
    <Layout activeTab={activeTab} setTab={setActiveTab}>
      {renderContent()}
    </Layout>
  );
}

function StatCard({ title, value, color }) {
  return (
    <div className={`${color} p-6 rounded-2xl shadow-lg transform hover:scale-105 transition-all cursor-default`}>
      <h3 className="text-white/80 text-lg mb-1">{title}</h3>
      <p className="text-4xl font-black">{value}</p>
    </div>
  );
}

export default App;
