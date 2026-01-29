# 🎓 English Center Management System (نظام إدارة سنتر تعليمي)

A comprehensive desktop application designed for educational centers to manage students, attendance, exams, and grades, with seamless WhatsApp integration for automated notifications.

##  Overview
This application streamlines the daily operations of an educational center. It replaces manual paperwork with a digital system that tracks student performance and keeps parents informed in real-time. Built as a cross-platform desktop app using **Electron**, it combines the power of a local database with a modern, responsive user interface.

##  Key Features
*   **Student Management**: Full CRUD operations for student records, including personal details, RFID codes, and group assignments.
*   **Smart Attendance**:
    *   **RFID Integration**: Fastcheck-in using RFID cards.
    *   **Automated WhatsApp**: Sends an instant "Arrived" message to parents upon check-in.
    *   **Absence Filtering**: Advanced filters to find students absent for N days.
*   **Exams & Grades**:
    *   Create exams and record scores.
    *   **Instant Results**: Automatically sends grade reports to parents via WhatsApp.
*   **Weekly Reports**: Analyze attendance trends and send bulk weekly reports to parents of students with low attendance.
*   **WhatsApp Integration**: Built-in QR code login to link the center's WhatsApp account for sending notifications.
*   **Dark Mode UI**: A premium, eye-friendly dark interface designed with Tailwind CSS.

##  Technology Stack

### Core Frameworks
*   **[Electron](https://www.electronjs.org/)**: To build a cross-platform desktop application using web technologies. Chosen for its ability to access system hardware (like RFID scanners via keyboard input simulation) and manage local files.
*   **[React](https://react.dev/) (Vite)**: For building a dynamic, high-performance user interface. Vite ensures lightning-fast development and build times.

### specific backend
*   **[Better-SQLite3](https://github.com/WiseLibs/better-sqlite3)**: A fast and simple library for SQLite. Used to store all data (Students, Attendance, Grades) locally on the user's machine, ensuring data privacy and offline capability.
*   **[@whiskeysockets/baileys](https://github.com/WhiskeySockets/Baileys)**: A lightweight, reverse-engineered WhatsApp API library. It allows the app to send messages and manage WhatsApp sessions directly without a third-party gateway service.

### Styling & UI
*   **[Tailwind CSS](https://tailwindcss.com/)**: Utility-first CSS framework for rapid UI development.
*   **[Lucide React](https://lucide.dev/)**: For beautiful, consistent SVG icons.

### Build & Distribution
*   **[Electron Builder](https://www.electron.build/)**: To package the application into a standalone `.exe` installer for Windows.

##  Project Structure
```
├── electron/
│   ├── main.cjs        # Main process: Window management, IPC handlers, SQLite logic
│   ├── preload.cjs     # Bridge between Main and Renderer (Security)
│   ├── db.cjs          # Database initialization and schema
│   └── whatsapp.cjs    # WhatsApp connection and message logic
├── src/
│   ├── pages/          # React components for each screen (Students, Attendance, etc.)
│   ├── components/     # Reusable UI components
│   └── App.jsx         # Main React entry point
└── release/            # Output folder for built installers
```

##  Installation & Setup

1.  **Clone the repository**
    ```bash
    git clone https://github.com/your-username/english-center-app.git
    cd english-center-app
    ```

2.  **Install Dependencies**
    ```bash
    npm i
    ```

3.  **Run in Development Mode**
    ```bash
    npm run dev
    ```
    *   Opens the React app on simple browser port.
    *   Launches the Electron window.

4.  **Build for Production (Windows)**
    ```bash
    npm run dist
    ```
    *   The installer will be created in the `release` folder.

##  Usage Guide
1.  **Login to WhatsApp**: Go to Settings and scan the QR code to link the center's phone.
2.  **Add Students**: Go to the Students page and add student details + Parent Phone number.
3.  **Mark Attendance**: Go to Attendance page. When a student scans their RFID card, attendance is marked and a message is sent.
4.  **Weekly Reports**: Use the "Weekly Report" button in Students page to filter and notify parents of absent students.


