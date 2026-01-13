
import React, { useState, useEffect } from 'react';
import { useAppStore } from '../contexts/AppContext';
import { Mail, Lock, User, ArrowRight, Loader2, CheckCircle2, ShieldCheck, ArrowLeft, Stars, Check, X, Info, KeyRound, MessageSquare, Headphones, PhoneCall, Globe, Monitor, Download } from 'lucide-react';

type AuthView = 'login' | 'signup' | 'verify_signup' | 'forgot' | 'reset_password' | 'support';

export const Auth: React.FC = () => {
    const { dispatch } = useAppStore();
    const [view, setView] = useState<AuthView>('login');
    const [isLoading, setIsLoading] = useState(false);

    // Notification State
    const [notification, setNotification] = useState<{ type: 'success' | 'error', message: string } | null>(null);

    // Form State
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [newPassword, setNewPassword] = useState('');
    const [name, setName] = useState('');
    const [verificationCode, setVerificationCode] = useState('');

    // Password Strength State
    const [passwordFocused, setPasswordFocused] = useState(false);

    // Clear notifications when view changes
    useEffect(() => {
        setNotification(null);
        setVerificationCode('');
        // Don't clear email as it might be needed across steps
        if (view === 'login') {
            setPassword('');
            setNewPassword('');
        }
    }, [view]);

    // Password Validation Logic
    const getPasswordStrength = (pwd: string) => [
        { id: 'len', label: 'At least 8 characters', valid: pwd.length >= 8 },
        { id: 'upper', label: 'One uppercase letter', valid: /[A-Z]/.test(pwd) },
        { id: 'lower', label: 'One lowercase letter', valid: /[a-z]/.test(pwd) },
        { id: 'num', label: 'One number', valid: /[0-9]/.test(pwd) },
        { id: 'special', label: 'One special char', valid: /[!@#$%^&*(),.?":{}|<>]/.test(pwd) },
    ];

    const passwordRequirements = getPasswordStrength(view === 'reset_password' ? newPassword : password);
    const isPasswordStrong = passwordRequirements.every(req => req.valid);

    const showNotification = (type: 'success' | 'error', message: string) => {
        setNotification({ type, message });
        // Auto hide after 5 seconds
        setTimeout(() => setNotification(null), 5000);
    };

    const handleLogin = () => {
        if (!email || !password) {
            showNotification('error', 'Please enter your email and password');
            return;
        }
        setIsLoading(true);
        setTimeout(() => {
            setIsLoading(false);
            dispatch({ type: 'LOGIN', payload: { name: 'Admin User', email: email } });
        }, 1500);
    };

    const handleSignupInit = () => {
        if (!email || !password || !name) {
            showNotification('error', 'Please fill in all fields');
            return;
        }
        if (!isPasswordStrong) {
            showNotification('error', 'Please choose a stronger password');
            return;
        }

        setIsLoading(true);
        setTimeout(() => {
            setIsLoading(false);
            setView('verify_signup');
            showNotification('success', 'OTP sent! Use code: 123456'); // Demo Hint
        }, 1000);
    };

    const handleVerifySignup = () => {
        if (verificationCode !== '123456') {
            showNotification('error', 'Invalid code. Try 123456');
            return;
        }
        setIsLoading(true);
        setTimeout(() => {
            setIsLoading(false);
            dispatch({ type: 'LOGIN', payload: { name: name, email: email } });
        }, 1500);
    };

    const handleForgotInit = () => {
        if (!email) {
            showNotification('error', 'Please enter your email address');
            return;
        }
        setIsLoading(true);
        setTimeout(() => {
            setIsLoading(false);
            setView('reset_password');
            showNotification('success', 'Reset code sent! Use code: 999999'); // Demo Hint
        }, 1000);
    };

    const handleResetPassword = () => {
        if (verificationCode !== '999999') {
            showNotification('error', 'Invalid code. Try 999999');
            return;
        }
        if (!isPasswordStrong) {
            showNotification('error', 'Please choose a stronger password');
            return;
        }

        setIsLoading(true);
        setTimeout(() => {
            setIsLoading(false);
            showNotification('success', 'Password updated successfully!');
            setTimeout(() => setView('login'), 1500);
        }, 1500);
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        setNotification(null);

        switch (view) {
            case 'login': return handleLogin();
            case 'signup': return handleSignupInit();
            case 'verify_signup': return handleVerifySignup();
            case 'forgot': return handleForgotInit();
            case 'reset_password': return handleResetPassword();
        }
    };

    const handleResendCode = () => {
        showNotification('success', 'Code resent! Check your email.');
    };

    // Render Helpers
    const renderHeader = () => {
        switch (view) {
            case 'login': return { title: 'Welcome back', subtitle: 'Enter your credentials to access your account.' };
            case 'signup': return { title: 'Create an account', subtitle: 'Get started with your free business account today.' };
            case 'verify_signup': return { title: 'Verify Email', subtitle: `We've sent a code to ${email}` };
            case 'forgot': return { title: 'Reset Password', subtitle: 'Enter your email to receive recovery instructions.' };
            case 'reset_password': return { title: 'New Password', subtitle: 'Enter the code and your new password.' };
            case 'support': return { title: 'Customer Care', subtitle: 'How can we help you today?' };
        }
    };

    const headerInfo = renderHeader();

    return (
        <div className="min-h-screen w-full flex bg-gray-50 dark:bg-gray-950 font-sans overflow-hidden">
            {/* Left Panel - Branding */}
            <div className="hidden lg:flex lg:w-1/2 relative overflow-hidden bg-gray-900 items-center justify-center animate-fade-in">
                <div className="absolute inset-0 bg-gradient-to-br from-rose-600 to-indigo-900 opacity-90 z-10"></div>
                <div className="absolute inset-0 bg-[url('https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&q=80')] bg-cover bg-center mix-blend-overlay z-0"></div>

                {/* Decorative Blobs */}
                <div className="absolute top-[-10%] left-[-10%] w-96 h-96 bg-rose-500 rounded-full mix-blend-multiply filter blur-3xl opacity-30 animate-blob z-20"></div>
                <div className="absolute top-[-10%] right-[-10%] w-96 h-96 bg-purple-500 rounded-full mix-blend-multiply filter blur-3xl opacity-30 animate-blob animation-delay-2000 z-20"></div>
                <div className="absolute bottom-[-20%] left-[20%] w-96 h-96 bg-pink-500 rounded-full mix-blend-multiply filter blur-3xl opacity-30 animate-blob animation-delay-4000 z-20"></div>

                <div className="relative z-20 flex flex-col justify-between p-16 h-full w-full text-white">
                    <div className="flex items-center gap-3 animate-slide-down">
                        <div className="w-12 h-12 bg-white/10 backdrop-blur-md border border-white/20 rounded-2xl flex items-center justify-center text-white font-black text-xl shadow-2xl animate-float">
                            O
                        </div>
                        <span className="text-2xl font-bold tracking-tight text-white drop-shadow-md">Organise karo<span className="text-rose-400">.</span></span>
                    </div>

                    <div className="space-y-8 animate-slide-up">
                        <h1 className="text-5xl xl:text-6xl font-extrabold leading-tight font-display tracking-tight">
                            Manage your business <br />
                            <span className="text-transparent bg-clip-text bg-gradient-to-r from-rose-200 to-indigo-200">like a pro.</span>
                        </h1>
                        <p className="text-lg text-rose-100/90 max-w-md leading-relaxed font-medium">
                            The all-in-one ERP solution for inventory, billing, party management, and AI-powered insights.
                        </p>
                    </div>

                    <div className="flex items-center gap-4 text-sm font-medium text-rose-200 animate-slide-up">
                        <div className="flex -space-x-4 animate-float-delayed">
                            {[1, 2, 3, 4].map(i => (
                                <div key={i} className="w-12 h-12 rounded-full border-[3px] border-rose-900/50 bg-gray-800 flex items-center justify-center overflow-hidden hover:-translate-y-2 hover:scale-110 transition-transform duration-300 shadow-lg">
                                    <img src={`https://i.pravatar.cc/100?img=${i + 10}`} alt="User" className="w-full h-full object-cover" />
                                </div>
                            ))}
                            <div className="w-12 h-12 rounded-full border-[3px] border-rose-900/50 bg-rose-600/80 backdrop-blur-sm flex items-center justify-center text-xs font-bold text-white shadow-lg">
                                +2k
                            </div>
                        </div>
                        <div className="flex flex-col">
                            <div className="flex items-center text-rose-300">
                                <Stars size={14} className="mr-1 fill-rose-300 animate-pulse" />
                                <Stars size={14} className="mr-1 fill-rose-300 animate-pulse delay-75" />
                                <Stars size={14} className="mr-1 fill-rose-300 animate-pulse delay-150" />
                            </div>
                            <p className="text-white font-semibold shadow-black drop-shadow-sm">Trusted by businesses</p>
                        </div>
                    </div>
                </div>
            </div>

            {/* Right Panel - Dynamic Auth Form */}
            <div className="w-full lg:w-1/2 flex items-center justify-center p-8 bg-white dark:bg-gray-950 relative animate-fade-in overflow-y-auto">

                {/* Top Right Download Button */}
                <div className="absolute top-8 right-8 z-30">
                    <button
                        onClick={() => alert("Desktop application build is in progress. Check back soon!")}
                        className="flex items-center gap-2 px-4 py-2.5 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl text-xs font-bold text-gray-600 dark:text-gray-400 hover:text-rose-600 dark:hover:text-rose-400 hover:border-rose-200 dark:hover:border-rose-900 transition-all shadow-sm hover:shadow-md active:scale-95 group"
                    >
                        <Monitor size={14} className="group-hover:text-rose-500" />
                        <span>Desktop App</span>
                        <Download size={12} className="opacity-40 group-hover:opacity-100" />
                    </button>
                </div>

                <div className="w-full max-w-md space-y-10 py-12">

                    {/* Dynamic Header */}
                    <div className="text-center lg:text-left">
                        <div className="lg:hidden flex justify-center mb-8">
                            <div className="w-14 h-14 bg-rose-600 rounded-2xl flex items-center justify-center text-white font-black text-3xl shadow-lg shadow-rose-600/30 animate-float">O</div>
                        </div>

                        <div className="animate-blur-in">
                            {(view === 'verify_signup' || view === 'reset_password') && (
                                <div className="flex items-center justify-center lg:justify-start mb-6">
                                    <div className="p-4 bg-emerald-50 dark:bg-emerald-900/20 rounded-2xl text-emerald-600 shadow-sm border border-emerald-100 dark:border-emerald-800">
                                        <ShieldCheck size={36} />
                                    </div>
                                </div>
                            )}
                            {(view === 'forgot') && (
                                <div className="flex items-center justify-center lg:justify-start mb-6">
                                    <div className="p-4 bg-blue-50 dark:bg-blue-900/20 rounded-2xl text-blue-600 shadow-sm border border-blue-100 dark:border-blue-800">
                                        <KeyRound size={36} />
                                    </div>
                                </div>
                            )}
                            {(view === 'support') && (
                                <div className="flex items-center justify-center lg:justify-start mb-6">
                                    <div className="p-4 bg-violet-50 dark:bg-violet-900/20 rounded-2xl text-violet-600 shadow-sm border border-violet-100 dark:border-violet-800">
                                        <Headphones size={36} />
                                    </div>
                                </div>
                            )}

                            <h2 className="text-4xl font-extrabold text-gray-900 dark:text-white tracking-tight font-display mb-3">
                                {headerInfo.title}
                            </h2>
                            <p className="text-lg text-gray-500 dark:text-gray-400 leading-relaxed">
                                {headerInfo.subtitle}
                            </p>
                        </div>
                    </div>

                    {/* Support View Content */}
                    {view === 'support' ? (
                        <div className="space-y-6 animate-fade-in">
                            <div className="grid grid-cols-1 gap-4">
                                <div className="p-4 bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl flex items-center gap-4 hover:border-violet-500 hover:bg-violet-50 dark:hover:bg-violet-900/20 transition-all cursor-pointer group">
                                    <div className="w-10 h-10 bg-white dark:bg-gray-800 rounded-full flex items-center justify-center text-violet-600 shadow-sm group-hover:scale-110 transition-transform">
                                        <PhoneCall size={20} />
                                    </div>
                                    <div>
                                        <h4 className="font-bold text-gray-900 dark:text-white">Call Us</h4>
                                        <p className="text-sm text-gray-500">+1 (800) 123-4567</p>
                                    </div>
                                </div>
                                <div className="p-4 bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl flex items-center gap-4 hover:border-violet-500 hover:bg-violet-50 dark:hover:bg-violet-900/20 transition-all cursor-pointer group">
                                    <div className="w-10 h-10 bg-white dark:bg-gray-800 rounded-full flex items-center justify-center text-violet-600 shadow-sm group-hover:scale-110 transition-transform">
                                        <Mail size={20} />
                                    </div>
                                    <div>
                                        <h4 className="font-bold text-gray-900 dark:text-white">Email Support</h4>
                                        <p className="text-sm text-gray-500">support@organisekaro.com</p>
                                    </div>
                                </div>
                                <div className="p-4 bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl flex items-center gap-4 hover:border-violet-500 hover:bg-violet-50 dark:hover:bg-violet-900/20 transition-all cursor-pointer group">
                                    <div className="w-10 h-10 bg-white dark:bg-gray-800 rounded-full flex items-center justify-center text-violet-600 shadow-sm group-hover:scale-110 transition-transform">
                                        <Globe size={20} />
                                    </div>
                                    <div>
                                        <h4 className="font-bold text-gray-900 dark:text-white">Live Chat</h4>
                                        <p className="text-sm text-gray-500">Available 9 AM - 6 PM</p>
                                    </div>
                                </div>
                            </div>
                            <div className="pt-4 text-center">
                                <p className="text-sm text-gray-500">
                                    Our team is available Mon-Fri to assist you with account access and technical issues.
                                </p>
                            </div>
                        </div>
                    ) : (
                        <form onSubmit={handleSubmit} className="space-y-6">

                            {/* Name Input (Signup Only) */}
                            {view === 'signup' && (
                                <div className="space-y-2 animate-blur-in delay-75">
                                    <label className="text-xs font-bold text-gray-700 dark:text-gray-300 uppercase tracking-wider ml-1">Full Name</label>
                                    <div className="relative group">
                                        <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                                            <User size={20} className="text-gray-400 group-focus-within:text-rose-500 transition-colors" />
                                        </div>
                                        <input
                                            type="text"
                                            value={name}
                                            onChange={(e) => setName(e.target.value)}
                                            className="block w-full pl-12 pr-4 py-4 border border-gray-200 dark:border-gray-800 rounded-xl leading-5 bg-gray-50 dark:bg-gray-900 text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-4 focus:ring-rose-500/10 focus:border-rose-500 transition-all duration-300 font-semibold sm:text-sm group-hover:bg-white dark:group-hover:bg-gray-800"
                                            placeholder="John Doe"
                                        />
                                    </div>
                                </div>
                            )}

                            {/* Email Input (Login, Signup, Forgot) */}
                            {(view === 'login' || view === 'signup' || view === 'forgot') && (
                                <div className="space-y-2 animate-blur-in delay-100">
                                    <label className="text-xs font-bold text-gray-700 dark:text-gray-300 uppercase tracking-wider ml-1">Email Address</label>
                                    <div className="relative group">
                                        <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                                            <Mail size={20} className="text-gray-400 group-focus-within:text-rose-500 transition-colors" />
                                        </div>
                                        <input
                                            type="email"
                                            value={email}
                                            onChange={(e) => setEmail(e.target.value)}
                                            className="block w-full pl-12 pr-4 py-4 border border-gray-200 dark:border-gray-800 rounded-xl leading-5 bg-gray-50 dark:bg-gray-900 text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-4 focus:ring-rose-500/10 focus:border-rose-500 transition-all duration-300 font-semibold sm:text-sm group-hover:bg-white dark:group-hover:bg-gray-800"
                                            placeholder="you@company.com"
                                        />
                                    </div>
                                </div>
                            )}

                            {/* Password Input (Login, Signup) */}
                            {(view === 'login' || view === 'signup') && (
                                <div className="space-y-2 animate-blur-in delay-150">
                                    <div className="flex justify-between items-center">
                                        <label className="text-xs font-bold text-gray-700 dark:text-gray-300 uppercase tracking-wider ml-1">Password</label>
                                        {view === 'login' && (
                                            <button
                                                type="button"
                                                onClick={() => setView('forgot')}
                                                className="text-xs font-bold text-rose-600 hover:text-rose-500 transition-colors"
                                            >
                                                Forgot?
                                            </button>
                                        )}
                                    </div>
                                    <div className="relative group">
                                        <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                                            <Lock size={20} className="text-gray-400 group-focus-within:text-rose-500 transition-colors" />
                                        </div>
                                        <input
                                            type="password"
                                            value={password}
                                            onFocus={() => setPasswordFocused(true)}
                                            onBlur={() => setPasswordFocused(false)}
                                            onChange={(e) => setPassword(e.target.value)}
                                            className="block w-full pl-12 pr-4 py-4 border border-gray-200 dark:border-gray-800 rounded-xl leading-5 bg-gray-50 dark:bg-gray-900 text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-4 focus:ring-rose-500/10 focus:border-rose-500 transition-all duration-300 font-semibold sm:text-sm group-hover:bg-white dark:group-hover:bg-gray-800"
                                            placeholder="********"
                                        />
                                    </div>
                                </div>
                            )}

                            {/* Verification Code Input (Verify, Reset) */}
                            {(view === 'verify_signup' || view === 'reset_password') && (
                                <div className="space-y-2 animate-blur-in delay-100">
                                    <label className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider ml-1">Verification Code</label>
                                    <div className="relative">
                                        <MessageSquare className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
                                        <input
                                            type="text"
                                            autoFocus
                                            value={verificationCode}
                                            onChange={(e) => setVerificationCode(e.target.value.replace(/[^0-9]/g, '').slice(0, 6))}
                                            className="block w-full pl-12 text-center tracking-[0.5em] text-2xl py-4 border-2 border-gray-200 dark:border-gray-800 rounded-xl bg-gray-50 dark:bg-gray-900 text-gray-900 dark:text-white placeholder-gray-300 focus:outline-none focus:border-rose-500 focus:ring-4 focus:ring-rose-500/10 transition-all font-bold font-mono"
                                            placeholder="000000"
                                        />
                                    </div>
                                </div>
                            )}

                            {/* New Password Input (Reset only) */}
                            {view === 'reset_password' && (
                                <div className="space-y-2 animate-blur-in delay-150">
                                    <label className="text-xs font-bold text-gray-700 dark:text-gray-300 uppercase tracking-wider ml-1">New Password</label>
                                    <div className="relative group">
                                        <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                                            <Lock size={20} className="text-gray-400 group-focus-within:text-rose-500 transition-colors" />
                                        </div>
                                        <input
                                            type="password"
                                            value={newPassword}
                                            onFocus={() => setPasswordFocused(true)}
                                            onBlur={() => setPasswordFocused(false)}
                                            onChange={(e) => setNewPassword(e.target.value)}
                                            className="block w-full pl-12 pr-4 py-4 border border-gray-200 dark:border-gray-800 rounded-xl leading-5 bg-gray-50 dark:bg-gray-900 text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-4 focus:ring-rose-500/10 focus:border-rose-500 transition-all duration-300 font-semibold sm:text-sm"
                                            placeholder="New secure password"
                                        />
                                    </div>
                                </div>
                            )}

                            {/* Password Strength Indicator (Signup & Reset) */}
                            {(view === 'signup' || view === 'reset_password') && (
                                <div className={`bg-gray-50 dark:bg-gray-900/50 p-4 rounded-xl border border-gray-100 dark:border-gray-800 animate-fade-in transition-all duration-300 overflow-hidden ${passwordFocused || newPassword || password ? 'max-h-60 opacity-100' : 'max-h-0 opacity-0 p-0 border-0'}`}>
                                    <div className="flex items-center gap-2 mb-3">
                                        <Info size={14} className="text-gray-500" />
                                        <span className="text-xs font-bold text-gray-500 uppercase tracking-wider">Password Requirements</span>
                                    </div>
                                    <div className="grid grid-cols-1 gap-2">
                                        {passwordRequirements.map((req) => (
                                            <div key={req.id} className="flex items-center gap-2.5">
                                                <div className={`p-0.5 rounded-full ${req.valid ? 'bg-emerald-500 text-white' : 'bg-gray-200 dark:bg-gray-700 text-gray-400'}`}>
                                                    {req.valid ? <Check size={10} strokeWidth={4} /> : <X size={10} strokeWidth={4} />}
                                                </div>
                                                <span className={`text-xs font-medium transition-colors ${req.valid ? 'text-gray-900 dark:text-white' : 'text-gray-500 dark:text-gray-400'}`}>
                                                    {req.label}
                                                </span>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}

                            {/* Notification Area */}
                            {notification && (
                                <div className={`p-4 border text-sm font-bold rounded-xl flex items-center animate-blur-in ${notification.type === 'error'
                                    ? 'bg-rose-50 dark:bg-rose-900/20 border-rose-100 dark:border-rose-900/50 text-rose-600 dark:text-rose-400'
                                    : 'bg-emerald-50 dark:bg-emerald-900/20 border-emerald-100 dark:border-emerald-900/50 text-emerald-600 dark:text-emerald-400'
                                    }`}>
                                    <div className={`p-1 rounded-full mr-3 shrink-0 ${notification.type === 'error' ? 'bg-rose-200 dark:bg-rose-800' : 'bg-emerald-200 dark:bg-emerald-800'}`}>
                                        {notification.type === 'error' ? <span className="block w-2 h-2 bg-rose-600 rounded-full"></span> : <span className="block w-2 h-2 bg-emerald-600 rounded-full"></span>}
                                    </div>
                                    {notification.message}
                                </div>
                            )}

                            {/* Primary Button */}
                            <div className="animate-blur-in delay-200">
                                <button
                                    type="submit"
                                    disabled={isLoading}
                                    className="w-full flex justify-center py-4 px-6 border border-transparent rounded-xl shadow-lg shadow-rose-600/20 text-sm font-bold text-white bg-rose-600 hover:bg-rose-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-rose-500 disabled:opacity-70 disabled:cursor-not-allowed transition-all hover:-translate-y-1 active:scale-[0.98] duration-200"
                                >
                                    {isLoading ? (
                                        <Loader2 className="animate-spin" size={24} />
                                    ) : (
                                        <span className="flex items-center text-base">
                                            {view === 'login' && 'Sign In to Dashboard'}
                                            {view === 'signup' && 'Create Free Account'}
                                            {(view === 'verify_signup' || view === 'reset_password') && 'Verify & Confirm'}
                                            {view === 'forgot' && 'Send Reset Link'}
                                            <ArrowRight size={18} className="ml-2" />
                                        </span>
                                    )}
                                </button>
                            </div>
                        </form>
                    )}

                    {/* Footer Navigation */}
                    <div className="animate-blur-in delay-300">
                        {(view === 'verify_signup' || view === 'reset_password' || view === 'support') ? (
                            <div className="flex justify-between items-center text-sm">
                                <button
                                    type="button"
                                    onClick={() => setView('login')} // Go back to login from support or nested flows
                                    className="text-gray-500 hover:text-gray-900 dark:hover:text-white font-bold flex items-center transition-colors hover:bg-gray-100 dark:hover:bg-gray-800 px-3 py-1.5 rounded-lg"
                                >
                                    <ArrowLeft size={16} className="mr-2" /> Back
                                </button>
                                {view !== 'support' && (
                                    <button
                                        type="button"
                                        onClick={handleResendCode}
                                        className="text-rose-600 hover:text-rose-700 font-bold transition-colors hover:bg-rose-50 dark:hover:bg-rose-900/20 px-3 py-1.5 rounded-lg"
                                    >
                                        Resend Code
                                    </button>
                                )}
                            </div>
                        ) : (
                            <>
                                {view === 'forgot' ? (
                                    <div className="text-center">
                                        <button
                                            onClick={() => setView('login')}
                                            className="text-sm font-bold text-gray-500 hover:text-gray-900 dark:hover:text-white flex items-center justify-center mx-auto transition-colors"
                                        >
                                            <ArrowLeft size={16} className="mr-2" /> Back to Login
                                        </button>
                                    </div>
                                ) : (
                                    <>
                                        <div className="relative mb-8">
                                            <div className="absolute inset-0 flex items-center">
                                                <div className="w-full border-t border-gray-200 dark:border-gray-800"></div>
                                            </div>
                                            <div className="relative flex justify-center text-sm">
                                                <span className="px-4 bg-white dark:bg-gray-950 text-gray-400 font-medium">Or continue with</span>
                                            </div>
                                        </div>

                                        <div className="text-center">
                                            <p className="text-base text-gray-600 dark:text-gray-400">
                                                {view === 'login' ? "Don't have an account? " : "Already have an account? "}
                                                <button
                                                    onClick={() => {
                                                        setView(view === 'login' ? 'signup' : 'login');
                                                        setNotification(null);
                                                    }}
                                                    className="font-bold text-rose-600 hover:text-rose-500 transition-colors hover:underline decoration-2 underline-offset-4"
                                                >
                                                    {view === 'login' ? 'Sign up for free' : 'Log in'}
                                                </button>
                                            </p>
                                        </div>

                                        {/* Customer Care Link */}
                                        {view === 'login' && (
                                            <div className="mt-8 text-center">
                                                <button
                                                    onClick={() => setView('support')}
                                                    className="text-xs font-bold text-gray-400 hover:text-indigo-500 transition-colors flex items-center justify-center mx-auto gap-2"
                                                >
                                                    <Headphones size={14} /> Need Help? Contact Support
                                                </button>
                                            </div>
                                        )}
                                    </>
                                )}
                            </>
                        )}

                        {view === 'signup' && (
                            <div className="mt-8 p-5 bg-gray-50 dark:bg-gray-900 rounded-xl border border-gray-100 dark:border-gray-800 animate-slide-up">
                                <h4 className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-3">Everything you need to grow</h4>
                                <ul className="grid grid-cols-2 gap-3 text-sm text-gray-600 dark:text-gray-400 font-medium">
                                    <li className="flex items-center"><CheckCircle2 size={16} className="text-emerald-500 mr-2.5 shrink-0" /> Inventory Tracking</li>
                                    <li className="flex items-center"><CheckCircle2 size={16} className="text-emerald-500 mr-2.5 shrink-0" /> Unlimited Invoices</li>
                                    <li className="flex items-center"><CheckCircle2 size={16} className="text-emerald-500 mr-2.5 shrink-0" /> AI Insights</li>
                                    <li className="flex items-center"><CheckCircle2 size={16} className="text-emerald-500 mr-2.5 shrink-0" /> Party Management</li>
                                </ul>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};
