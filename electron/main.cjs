const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('path');
const { initDB, db } = require('./db.cjs');
const { connectToWhatsApp, sendMessage } = require('./whatsapp.cjs');

let mainWindow;

function createWindow() {
    mainWindow = new BrowserWindow({
        width: 1200,
        height: 1000,
        webPreferences: {
            preload: path.join(__dirname, 'preload.cjs'),
            contextIsolation: true,
            nodeIntegration: false,
        },
        autoHideMenuBar: true,
    });

    const isDev = !app.isPackaged;
    const startURL = isDev
        ? 'http://localhost:5173'
        : `file://${path.join(__dirname, '../dist/index.html')}`;

    mainWindow.loadURL(startURL);

    if (isDev) {
        mainWindow.webContents.openDevTools();
    }

    mainWindow.on('closed', () => (mainWindow = null));

    // Initialize services
    initDB();
    connectToWhatsApp(mainWindow);

    // Auto-launch on Windows
    if (process.platform === 'win32' && app.isPackaged) {
        app.setLoginItemSettings({
            openAtLogin: true,
            path: app.getPath('exe'),
        });
    }
}

app.on('ready', createWindow);

app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') {
        app.quit();
    }
});

// IPC Handlers
ipcMain.handle('get-students', () => {
    return db.prepare('SELECT * FROM Students').all();
});

ipcMain.handle('get-groups', () => {
    try {
        const rows = db.prepare("SELECT DISTINCT group_name FROM Students WHERE group_name IS NOT NULL AND group_name != ''").all();
        return rows.map(r => r.group_name);
    } catch (err) {
        console.error('Get Groups Error:', err);
        return [];
    }
});

ipcMain.handle('get-student-details', (event, studentId) => {
    const student = db.prepare('SELECT * FROM Students WHERE id = ?').get(studentId);
    const attendance = db.prepare('SELECT * FROM Attendance WHERE student_id = ? ORDER BY date DESC, time DESC').all(studentId);
    const grades = db.prepare(`
        SELECT Grades.*, Exams.name as examName, Exams.date as examDate, Exams.max_score
        FROM Grades
        JOIN Exams ON Grades.exam_id = Exams.id
        WHERE Grades.student_id = ?
        ORDER BY Exams.date DESC
    `).all(studentId);

    // Calculate absence days (days since last attendance)
    let daysAbsent = 'لم يحضر أبداً';
    if (attendance.length > 0) {
        const lastAttendance = new Date(attendance[0].date);
        const today = new Date();
        const diffTime = Math.abs(today - lastAttendance);
        daysAbsent = Math.floor(diffTime / (1000 * 60 * 60 * 24));
    }

    return { student, attendance, grades, daysAbsent };
});

ipcMain.handle('add-student', (event, student) => {
    try {
        const info = db.prepare('INSERT INTO Students (code, name, group_name, parent_phone, rfid_id) VALUES (?, ?, ?, ?, ?)')
            .run(student.code, student.name, student.group_name, student.parent_phone, student.rfid_id);
        return { success: true, id: info.lastInsertRowid };
    } catch (err) {
        console.error('Add Student Error:', err);
        return { success: false, error: err.message };
    }
});

ipcMain.handle('update-student', (event, student) => {
    try {
        db.prepare('UPDATE Students SET code = ?, name = ?, group_name = ?, parent_phone = ?, rfid_id = ? WHERE id = ?')
            .run(student.code, student.name, student.group_name, student.parent_phone, student.rfid_id, student.id);
        return { success: true };
    } catch (err) {
        console.error('Update Student Error:', err);
        return { success: false, error: err.message };
    }
});

ipcMain.handle('delete-student', (event, id) => {
    // Also delete attendance and grades for this student
    db.prepare('DELETE FROM Attendance WHERE student_id = ?').run(id);
    db.prepare('DELETE FROM Grades WHERE student_id = ?').run(id);
    return db.prepare('DELETE FROM Students WHERE id = ?').run(id);
});

ipcMain.handle('mark-attendance', async (event, rfidId) => {
    const student = db.prepare('SELECT * FROM Students WHERE rfid_id = ?').get(rfidId);
    if (!student) return { success: false, error: 'Student not found' };

    const today = new Date().toISOString().split('T')[0];
    const time = new Date().toLocaleTimeString('ar-EG');

    const existing = db.prepare('SELECT id FROM Attendance WHERE student_id = ? AND date = ?').get(student.id, today);
    if (existing) return { success: false, error: 'تم تسجيل الحضور مسبقاً اليوم' };

    db.prepare('INSERT INTO Attendance (student_id, date, time, status) VALUES (?, ?, ?, ?)')
        .run(student.id, today, time, 'PRESENT');

    // Send WhatsApp message asynchronously
    const msg = `تم تسجيل حضور الطالب ${student.name} الساعة ${time}`;
    sendMessage(student.parent_phone, msg);

    return { success: true, studentName: student.name, time };
});

ipcMain.handle('get-attendance', () => {
    return db.prepare(`
        SELECT Attendance.*, Students.name as studentName 
        FROM Attendance 
        JOIN Students ON Attendance.student_id = Students.id 
        ORDER BY Attendance.id DESC LIMIT 100
    `).all();
});

ipcMain.handle('get-absent-students', (event, days) => {
    // Current date minus N days
    const dateLimit = new Date();
    dateLimit.setDate(dateLimit.getDate() - days);
    const dateString = dateLimit.toISOString().split('T')[0];

    // Subquery: get students who HAVE attended since dateString
    // Main query: get students NOT in that list
    return db.prepare(`
        SELECT * FROM Students 
        WHERE id NOT IN (
            SELECT DISTINCT student_id FROM Attendance WHERE date >= ?
        )
    `).all(dateString);
});

ipcMain.handle('get-whatsapp-qr', () => {
    const { getQR } = require('./whatsapp.cjs');
    return getQR();
});

ipcMain.handle('get-whatsapp-status', () => {
    const { isConnected } = require('./whatsapp.cjs');
    return isConnected();
});

ipcMain.handle('logout-whatsapp', () => {
    const { logoutWhatsApp } = require('./whatsapp.cjs');
    return logoutWhatsApp();
});

// Weekly Reporting Handlers
ipcMain.handle('get-weekly-analytics', () => {
    try {
        const today = new Date();
        // Calculate start of week (Saturday)
        const dayIndex = today.getDay(); // 0(Sun) - 6(Sat)
        // If Sat(6), diff=0. If Sun(0), diff=1. If Fri(5), diff=6.
        const daysFromSaturday = (dayIndex + 1) % 7;

        const startOfWeek = new Date(today);
        startOfWeek.setDate(today.getDate() - daysFromSaturday);
        const dateStr = startOfWeek.toISOString().split('T')[0];

        // Fetch Students with their attendance this week
        // LEFT JOIN ensures we get students even with 0 attendance
        const rows = db.prepare(`
            SELECT S.id, S.name, S.group_name, S.parent_phone, A.date
            FROM Students S
            LEFT JOIN Attendance A ON S.id = A.student_id AND A.date >= ?
            ORDER BY S.group_name, S.name, A.date
        `).all(dateStr);

        const analytics = {};
        const daysMap = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];

        rows.forEach(row => {
            if (!analytics[row.id]) {
                analytics[row.id] = {
                    id: row.id,
                    name: row.name,
                    group_name: row.group_name,
                    parent_phone: row.parent_phone,
                    attendanceCount: 0,
                    attendedDays: []
                };
            }

            if (row.date) {
                // Ensure unique days count
                const d = new Date(row.date);
                const dayName = daysMap[d.getDay()];
                if (!analytics[row.id].attendedDays.includes(dayName)) {
                    analytics[row.id].attendedDays.push(dayName);
                    analytics[row.id].attendanceCount++;
                }
            }
        });

        return Object.values(analytics);
    } catch (err) {
        console.error('Get Weekly Analytics Error:', err);
        return [];
    }
});

ipcMain.handle('send-weekly-report', async (event, students) => {
    let count = 0;
    try {
        for (const s of students) {
            if (!s.parent_phone) continue;

            const daysStr = s.attendedDays.join('، ');
            let msg = '';

            if (s.attendanceCount === 0) {
                msg = `تنبيه من السنتر: الطالب ${s.name} تغيب طوال هذا الأسبوع ولم يحضر أي حصة. يرجى المتابعة لعدم التأثير على مستواه.`;
            } else {
                msg = `تقرير الحضور الأسبوعي: الطالب ${s.name} حضر ${s.attendanceCount} أيام فقط هذا الأسبوع (${daysStr}). يرجى متابعة الحظور بانتظام.`;
            }

            // Await to ensure delivery attempt and prevent flooding
            await sendMessage(s.parent_phone, msg);
            count++;

            // 1 second delay between messages to be safe
            await new Promise(r => setTimeout(r, 1000));
        }
        return { success: true, count };
    } catch (err) {
        console.error('Send Weekly Report Error:', err);
        return { success: false, error: err.message };
    }
});

// Exam & Grades Handlers
ipcMain.handle('get-exams', () => {
    return db.prepare('SELECT * FROM Exams ORDER BY id DESC').all();
});

ipcMain.handle('add-exam', (event, exam) => {
    try {
        const info = db.prepare('INSERT INTO Exams (name, date, max_score) VALUES (?, ?, ?)')
            .run(exam.name, exam.date, exam.max_score);
        return { success: true, id: info.lastInsertRowid };
    } catch (err) {
        console.error('Add Exam Error:', err);
        return { success: false, error: err.message };
    }
});

ipcMain.handle('get-grades', (event, examId) => {
    return db.prepare(`
        SELECT Students.id as student_id, Students.name, Students.code, Students.parent_phone, Grades.score, Grades.id as grade_id
        FROM Students
        LEFT JOIN Grades ON Students.id = Grades.student_id AND Grades.exam_id = ?
    `).all(examId);
});

ipcMain.handle('save-grade', async (event, { studentId, examId, score, studentName, parentPhone, examName }) => {
    try {
        const existing = db.prepare('SELECT id FROM Grades WHERE student_id = ? AND exam_id = ?').get(studentId, examId);

        if (existing) {
            db.prepare('UPDATE Grades SET score = ? WHERE id = ?').run(score, existing.id);
        } else {
            db.prepare('INSERT INTO Grades (student_id, exam_id, score) VALUES (?, ?, ?)').run(studentId, examId, score);
        }

        // Send WhatsApp notification
        if (parentPhone) {
            const msg = `درجة الطالب ${studentName} في اختبار ${examName} هي: ${score}`;
            sendMessage(parentPhone, msg);
        }

        return { success: true };
    } catch (err) {
        console.error('Save Grade Error:', err);
        return { success: false, error: err.message };
    }
});
