import React, { useState, useEffect, useRef } from 'react';
import { Scan } from 'lucide-react';

export default function Attendance() {
    const [lastScan, setLastScan] = useState(null);
    const [error, setError] = useState(null);
    const [buffer, setBuffer] = useState('');
    const inputRef = useRef(null);

    useEffect(() => {
        // Keep focus on a hidden input to capture RFID data
        const focusInterval = setInterval(() => {
            if (document.activeElement?.tagName !== 'INPUT') {
                inputRef.current?.focus();
            }
        }, 1000);
        return () => clearInterval(focusInterval);
    }, []);

    const handleKeyDown = async (e) => {
        if (e.key === 'Enter') {
            if (buffer.length > 0) {
                processScan(buffer);
                setBuffer('');
            }
        } else if (e.key.length === 1) {
            setBuffer((prev) => prev + e.key);
        }
    };

    const processScan = async (rfidId) => {
        setError(null);
        try {
            const result = await window.electronAPI.markAttendance(rfidId);
            if (result.success) {
                setLastScan(result);
                playSuccess();
                // Clear after 3 seconds
                setTimeout(() => setLastScan(null), 3000);
            } else {
                setError(result.error);
                playError();
                setTimeout(() => setError(null), 3000);
            }
        } catch (err) {
            setError('حدث خطأ في النظام');
            playError();
        }
    };

    const playSuccess = () => {
        const audio = new Audio('https://assets.mixkit.co/active_storage/sfx/2869/2869-preview.mp3');
        audio.play().catch(() => { });
    };

    const playError = () => {
        const audio = new Audio('https://assets.mixkit.co/active_storage/sfx/2873/2873-preview.mp3');
        audio.play().catch(() => { });
    };

    return (
        <div className="flex flex-col items-center justify-center h-full space-y-8 text-center">
            <h2 className="text-4xl font-bold mb-10 text-primary">شاشة تسجيل الحضور</h2>

            <input
                ref={inputRef}
                type="text"
                className="opacity-0 absolute -z-10"
                onKeyDown={handleKeyDown}
                autoFocus
            />

            <div className={`w-80 h-80 rounded-full border-8 flex items-center justify-center transition-all duration-300 ${lastScan ? 'border-green-500 bg-green-500/10' : error ? 'border-red-500 bg-red-500/10' : 'border-slate-700 animate-pulse'
                }`}>
                <Scan size={120} className={lastScan ? 'text-green-500' : error ? 'text-red-500' : 'text-slate-400'} />
            </div>

            <div className="h-20 flex flex-col items-center">
                {lastScan ? (
                    <div className="bg-green-600 px-8 py-4 rounded-xl shadow-xl animate-bounce">
                        <p className="text-2xl font-bold">تم تسجيل حضور: {lastScan.studentName}</p>
                        <p className="text-lg opacity-80">{lastScan.time}</p>
                    </div>
                ) : error ? (
                    <div className="bg-red-600 px-8 py-4 rounded-xl shadow-xl">
                        <p className="text-2xl font-bold font-arabic">{error}</p>
                    </div>
                ) : (
                    <p className="text-3xl font-medium text-slate-300">من فضلك مرّر الكارت الخاص بك</p>
                )}
            </div>

            <div className="mt-20 grid grid-cols-2 gap-4 text-slate-400">
                <div className="p-4 border border-slate-700 rounded-lg">
                    <p className="text-sm">الكارت المقروء حالياً</p>
                    <p className="font-mono text-xl">{buffer || '---'}</p>
                </div>
                <div className="p-4 border border-slate-700 rounded-lg">
                    <p className="text-sm">حالة الموظف</p>
                    <p className="text-green-500 font-bold">نشط</p>
                </div>
            </div>
        </div>
    );
}
