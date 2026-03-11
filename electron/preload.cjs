const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
    getStudents: () => ipcRenderer.invoke('get-students'),
    getGroups: () => ipcRenderer.invoke('get-groups'),
    getStudentDetails: (id) => ipcRenderer.invoke('get-student-details', id),
    addStudent: (student) => ipcRenderer.invoke('add-student', student),
    markAttendance: (rfidId) => ipcRenderer.invoke('mark-attendance', rfidId),
    getAttendance: () => ipcRenderer.invoke('get-attendance'),
    getAbsentStudents: (days) => ipcRenderer.invoke('get-absent-students', days),
    getWhatsAppQR: () => ipcRenderer.invoke('get-whatsapp-qr'),
    getWhatsAppStatus: () => ipcRenderer.invoke('get-whatsapp-status'),
    logoutWhatsApp: () => ipcRenderer.invoke('logout-whatsapp'),
    updateStudent: (student) => ipcRenderer.invoke('update-student', student),
    deleteStudent: (id) => ipcRenderer.invoke('delete-student', id),
    getExams: () => ipcRenderer.invoke('get-exams'),
    addExam: (exam) => ipcRenderer.invoke('add-exam', exam),
    getGrades: (examId) => ipcRenderer.invoke('get-grades', examId),
    saveGrade: (data) => ipcRenderer.invoke('save-grade', data),
    getWeeklyAnalytics: () => ipcRenderer.invoke('get-weekly-analytics'),
    sendWeeklyReport: (students) => ipcRenderer.invoke('send-weekly-report', students),
    onWhatsAppQR: (callback) => ipcRenderer.on('whatsapp-qr', (_event, value) => callback(value)),
    onWhatsAppStatus: (callback) => ipcRenderer.on('whatsapp-status', (_event, value) => callback(value)),
});
