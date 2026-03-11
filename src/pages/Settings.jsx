import React, { useState, useEffect } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { MessageSquare, RefreshCw, CheckCircle2, AlertCircle } from 'lucide-react';

export default function Settings() {
    const [qrCode, setQrCode] = useState(null);
    const [connected, setConnected] = useState(false);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const checkStatus = async () => {
            try {
                const isConn = await window.electronAPI.getWhatsAppStatus();
                setConnected(isConn);
                if (!isConn) {
                    const qr = await window.electronAPI.getWhatsAppQR();
                    setQrCode(qr);
                }
                setLoading(false);
            } catch (err) {
                console.error("Failed to check WA status", err);
                setLoading(false);
            }
        };

        checkStatus();

        const unregisterQR = window.electronAPI.onWhatsAppQR((qr) => {
            console.log("Received new QR via event");
            setQrCode(qr);
            setConnected(false);
            setLoading(false);
        });

        const unregisterStatus = window.electronAPI.onWhatsAppStatus((status) => {
            console.log("Received status update:", status);
            if (status === 'connected') {
                setConnected(true);
                setQrCode(null);
            } else {
                setConnected(false);
            }
            setLoading(false);
        });

        return () => {
            // If they returned cleanup functions
            if (typeof unregisterQR === 'function') unregisterQR();
            if (typeof unregisterStatus === 'function') unregisterStatus();
        };
    }, []);

    return (
        <div className="max-w-4xl mx-auto space-y-8 animate-in fade-in duration-500">
            <h2 className="text-3xl font-bold">إعدادات النظام</h2>

            <div className="bg-slate-900 border border-slate-700 rounded-2xl p-8 shadow-2xl">
                <div className="flex items-center gap-4 mb-8">
                    <div className={`${connected ? 'bg-green-600/20' : 'bg-orange-600/20'} p-3 rounded-xl transition-colors`}>
                        <MessageSquare className={connected ? 'text-green-500' : 'text-orange-500'} size={32} />
                    </div>
                    <div>
                        <h3 className="text-xl font-bold font-arabic">إدارة الواتساب</h3>
                        <p className="text-slate-400 font-arabic">
                            {connected ? 'النظام متصل حالياً وجاهز لإرسال الرسائل' : 'امسح الكود لتفعيل الإشعارات التلقائية لأولياء الأمور'}
                        </p>
                    </div>
                </div>

                <div className="flex flex-col md:flex-row items-center gap-10">
                    <div className="bg-white p-4 rounded-2xl shadow-inner min-w-[282px] min-h-[282px] flex items-center justify-center">
                        {loading ? (
                            <div className="flex flex-col items-center gap-4 text-slate-400">
                                <RefreshCw size={48} className="animate-spin" />
                                <p className="font-arabic">جاري التحميل...</p>
                            </div>
                        ) : qrCode && !connected ? (
                            <div className="flex flex-col items-center gap-2">
                                <QRCodeSVG value={qrCode} size={250} level="H" />
                                <p className="text-slate-900 text-xs font-mono mt-2">QR Code Ready</p>
                            </div>
                        ) : connected ? (
                            <div className="flex flex-col items-center justify-center text-slate-900 text-center gap-4">
                                <div className="bg-green-100 p-6 rounded-full">
                                    <CheckCircle2 size={80} className="text-green-600" />
                                </div>
                                <div>
                                    <p className="font-bold text-2xl font-arabic">متصل بنجاح</p>
                                    <p className="text-slate-500 text-sm">WhatsApp API Active</p>
                                </div>
                            </div>
                        ) : (
                            <div className="flex flex-col items-center justify-center text-slate-400 text-center gap-4">
                                <RefreshCw size={48} className="animate-spin text-primary" />
                                <p className="font-arabic">جاري توليد الكود أو انتظار الاتصال...</p>
                            </div>
                        )}
                    </div>

                    <div className="flex-1 space-y-4 text-right" dir="rtl">
                        <div className="bg-slate-800 p-6 rounded-xl border border-slate-700">
                            <h4 className="font-bold mb-4 flex items-center gap-2">
                                <AlertCircle size={18} className="text-primary" />
                                تعليمات الربط:
                            </h4>
                            <ul className="space-y-3 text-slate-300">
                                <li className="flex items-start gap-2">
                                    <span className="bg-primary/20 text-primary w-6 h-6 rounded-full flex items-center justify-center text-xs mt-1 shrink-0">1</span>
                                    <span>افتح تطبيق واتساب على هاتفك المحمول.</span>
                                </li>
                                <li className="flex items-start gap-2">
                                    <span className="bg-primary/20 text-primary w-6 h-6 rounded-full flex items-center justify-center text-xs mt-1 shrink-0">2</span>
                                    <span>اذهب إلى **الإعدادات** {'>'} **الأجهزة المرتبطة**.</span>
                                </li>
                                <li className="flex items-start gap-2">
                                    <span className="bg-primary/20 text-primary w-6 h-6 rounded-full flex items-center justify-center text-xs mt-1 shrink-0">3</span>
                                    <span>اضغط على **ربط جهاز** ووجه كاميرا الهاتف نحو الكود المقابل.</span>
                                </li>
                            </ul>
                        </div>

                        <div className="bg-blue-900/20 border border-blue-800/50 p-4 rounded-xl text-blue-300 text-sm">
                            <p>💡 يتم تشفير المحادثات وحفظ الجلسة محلياً على جهازك فقط.</p>
                        </div>

                        <button
                            onClick={async () => {
                                setLoading(true);
                                await window.electronAPI.logoutWhatsApp();
                            }}
                            disabled={!connected}
                            className={`w-full font-bold py-3 rounded-xl transition-all border ${connected
                                ? 'bg-red-900/20 border-red-800 text-red-500 hover:bg-red-900/40'
                                : 'bg-slate-800 border-slate-700 text-slate-500 cursor-not-allowed'
                                }`}
                        >
                            قطع الاتصال (Logout)
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}
