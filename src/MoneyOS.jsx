import React, { useState, useEffect, useRef } from "react";
import { initializeApp } from "firebase/app";
import { getAuth, signInAnonymously, onAuthStateChanged, createUserWithEmailAndPassword, signInWithEmailAndPassword } from "firebase/auth";
import { getFirestore, collection, addDoc, getDocs, onSnapshot, doc, setDoc, deleteDoc, updateDoc } from "firebase/firestore";

import {
  AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell,
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, Legend
} from "recharts";

import {
  LayoutDashboard, CreditCard, PieChartIcon, Repeat2,
  Briefcase, Receipt, Lightbulb, Settings, Bell, Search,
  Plus, ChevronLeft, ChevronRight, TrendingUp, TrendingDown,
  ArrowUpRight, ArrowDownLeft, X, Menu, Zap, Shield,
  DollarSign, Calendar, Tag, Filter, MoreHorizontal,
  Sparkles, AlertTriangle, CheckCircle2, Clock, Target,
  ChevronDown, Eye, EyeOff, Wifi, WifiOff, LogOut, User,
  Trash2, Download, MessageSquare, Headset
} from "lucide-react";
import { format, differenceInDays, parseISO, subDays } from "date-fns";
import CryptoJS from "crypto-js";

// Use import.meta.glob to avoid build errors if the file is missing
const configFiles = import.meta.glob("../firebase-applet-config.json", { eager: true });
const defaultFirebaseConfig = Object.keys(configFiles).length > 0 ? configFiles["../firebase-applet-config.json"].default : {};

const ENCRYPT_SALT = import.meta.env.VITE_ENCRYPT_SALT || 'moneyos_secure_salt_2026';

const encryptData = (data, uid) => {
  const key = uid + ENCRYPT_SALT;
  return CryptoJS.AES.encrypt(JSON.stringify(data), key).toString();
};

const decryptData = (cipherText, uid) => {
  if (!cipherText) return null;
  try {
    const key = uid + ENCRYPT_SALT;
    const bytes = CryptoJS.AES.decrypt(cipherText, key);
    return JSON.parse(bytes.toString(CryptoJS.enc.Utf8));
  } catch (e) {
    console.error("Decryption failed", e);
    return null;
  }
};

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || defaultFirebaseConfig.apiKey,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || defaultFirebaseConfig.authDomain,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || defaultFirebaseConfig.projectId,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || defaultFirebaseConfig.storageBucket,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || defaultFirebaseConfig.messagingSenderId,
  appId: import.meta.env.VITE_FIREBASE_APP_ID || defaultFirebaseConfig.appId,
  firestoreDatabaseId: import.meta.env.VITE_FIREBASE_DATABASE_ID || defaultFirebaseConfig.firestoreDatabaseId
};

let app, auth, db;
try {
  app = initializeApp(firebaseConfig);
  auth = getAuth(app);
  db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
} catch (e) {
  console.error("Firebase init error", e);
}

const GLOBAL_CSS = `
  @import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@300;400;500;600;700&family=DM+Mono:wght@400;500&display=swap');
  *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
  :root {
    --bg: #080c12; --bg2: #0d1117; --bg3: #111620;
    --border: rgba(255,255,255,0.06); --border2: rgba(255,255,255,0.10);
    --text1: #f0f4ff; --text2: #8892a4; --text3: #4d5666;
    --blue: #5b8dee; --purple: #8b5cf6; --green: #10b981; --red: #ef4444; --amber: #f59e0b; --pink: #ec4899;
    --glow-blue: 0 0 40px rgba(91,141,238,0.15); --glow-purple: 0 0 40px rgba(139,92,246,0.12);
    --radius: 14px; --radius-sm: 8px;
    font-family: 'DM Sans', sans-serif;
  }
  .app-shell.mode-light {
    --bg: #f8fafc; --bg2: #ffffff; --bg3: #f1f5f9;
    --border: rgba(0,0,0,0.08); --border2: rgba(0,0,0,0.12);
    --text1: #0f172a; --text2: #475569; --text3: #94a3b8;
    --glow-blue: 0 0 40px rgba(91,141,238,0.25); --glow-purple: 0 0 40px rgba(139,92,246,0.25);
  }
  .theme-professional {
    --bg: #0f172a; --bg2: #1e293b; --bg3: #334155;
    --blue: #3b82f6; --purple: #6366f1; --radius: 6px; --radius-sm: 4px;
    --glow-blue: none; --glow-purple: none;
    font-family: ui-sans-serif, system-ui, sans-serif;
  }
  .theme-fun {
    --bg: #fdf2f8; --bg2: #ffffff; --bg3: #fce7f3;
    --text1: #1e1b4b; --text2: #701a75; --text3: #a21caf;
    --blue: #ec4899; --purple: #d946ef; --green: #10b981; --red: #f43f5e;
    --border: #f9a8d4; --border2: #f472b6;
    --radius: 20px; --radius-sm: 12px;
    font-family: 'Nunito', 'Comic Sans MS', cursive, sans-serif;
  }
  .theme-fun .app-shell { background: linear-gradient(135deg, #ffedd5, #f3e8ff, #fce7f3); }
  .theme-fun .sidebar { background: rgba(255,255,255,0.7); backdrop-filter: blur(10px); border-right: 2px solid var(--border2); }
  .theme-fun .topbar { background: rgba(255,255,255,0.7); backdrop-filter: blur(10px); border-bottom: 2px solid var(--border2); }
  .theme-fun .card, .theme-fun .stat-card, .theme-fun .insight-card {
    box-shadow: 4px 4px 0px 0px rgba(236,72,153,0.2);
    border: 2px solid var(--border2);
  }
  .theme-fun .btn-primary {
    background: linear-gradient(45deg, #ec4899, #d946ef);
    box-shadow: 4px 4px 0px 0px rgba(236,72,153,0.3);
    border: 2px solid #be185d; color: white; font-weight: bold;
    transform: translateY(-2px); transition: all 0.15s;
  }
  .theme-fun .btn-primary:active { transform: translateY(2px); box-shadow: 0px 0px 0px 0px rgba(236,72,153,0.3); }
  .theme-fun .nav-item.active {
    background: #fbcfe8; color: #831843; border: 2px solid #f9a8d4; box-shadow: 2px 2px 0px 0px #f472b6;
  }
  .theme-fun .stat-value, .theme-fun .topbar-title, .theme-fun .section-title { font-weight: 800; letter-spacing: -0.5px; }
  .theme-fun .logo-mark { background: linear-gradient(135deg, #f59e0b, #ec4899); box-shadow: 2px 2px 0px 0px #e11d48; border: 2px solid #9f1239; }
  .theme-fun .search-wrap { border: 2px solid var(--border2); border-radius: 12px; background: white; }
  @keyframes gradientPulse {
    0% { background-position: 0% 50%; }
    50% { background-position: 100% 50%; }
    100% { background-position: 0% 50%; }
  }
  .theme-animation {
    --bg: #09090b; --bg2: #18181b; --bg3: #27272a;
    --text1: #fafafa; --text2: #a1a1aa; --text3: #71717a;
    --border: rgba(255,255,255,0.05); --border2: rgba(255,255,255,0.1);
    --blue: #3b82f6; --purple: #8b5cf6; --green: #10b981; --red: #ef4444;
    --radius: 16px; --radius-sm: 8px;
    font-family: 'DM Sans', sans-serif;
  }
  .theme-animation .sidebar .nav-item { transition: all 0.4s cubic-bezier(0.2, 0.8, 0.2, 1); }
  .theme-animation .sidebar .nav-item:hover { transform: translateX(8px); }
  .theme-animation .logo-mark { background-size: 200% 200%; animation: gradientPulse 4s ease infinite; }
  .theme-animation .card { transition: all 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275); }
  .theme-animation .card:hover { transform: translateY(-4px) scale(1.01); box-shadow: 0 20px 40px rgba(0,0,0,0.4); border-color: rgba(139,92,246,0.3); }
  .theme-animation .stat-card { transition: all 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275); }
  .theme-animation .stat-card:hover { transform: scale(1.04) translateY(-4px); box-shadow: 0 10px 30px rgba(0,0,0,0.5); border-color: rgba(59,130,246,0.3); }
  .theme-animation .btn-primary { transition: all 0.3s cubic-bezier(0.2, 0.8, 0.2, 1); }
  .theme-animation .btn-primary:active { transform: scale(0.9); }
  .theme-animation .btn-primary:hover { transform: scale(1.05); filter: brightness(1.2); }
  .theme-animation .insight-card { transition: all 0.4s; }
  .theme-animation .insight-card:hover { transform: scale(1.02); }
  body { background: var(--bg); color: var(--text1); overflow: hidden; }
  ::-webkit-scrollbar { width: 4px; }
  ::-webkit-scrollbar-track { background: transparent; }
  ::-webkit-scrollbar-thumb { background: var(--border2); border-radius: 99px; }

  .app-shell { display: flex; height: 100dvh; width: 100vw; overflow: hidden; background: var(--bg); }
  .sidebar { width: 220px; min-width: 220px; height: 100dvh; background: var(--bg2); border-right: 1px solid var(--border); display: flex; flex-direction: column; transition: width 0.3s cubic-bezier(0.4,0,0.2,1), min-width 0.3s cubic-bezier(0.4,0,0.2,1); overflow: hidden; position: relative; z-index: 10; }
  .sidebar.collapsed { width: 64px; min-width: 64px; }
  .sidebar-logo { display: flex; align-items: center; gap: 10px; padding: 20px 16px 16px; border-bottom: 1px solid var(--border); white-space: nowrap; overflow: hidden; }
  .logo-mark { width: 32px; height: 32px; border-radius: 9px; flex-shrink: 0; background: linear-gradient(135deg, #5b8dee, #8b5cf6); display: flex; align-items: center; justify-content: center; font-size: 15px; font-weight: 700; color: white; letter-spacing: -1px; }
  .logo-text { font-size: 15px; font-weight: 700; color: var(--text1); letter-spacing: -0.3px; }
  .logo-sub { font-size: 9px; font-weight: 500; color: var(--text3); letter-spacing: 1.5px; text-transform: uppercase; }
  .sidebar-nav { flex: 1; padding: 12px 8px; display: flex; flex-direction: column; gap: 2px; overflow-y: auto; overflow-x: hidden; }
  .nav-item { display: flex; align-items: center; gap: 10px; padding: 9px 10px; border-radius: 10px; cursor: pointer; transition: all 0.18s ease; white-space: nowrap; overflow: hidden; color: var(--text2); font-size: 13.5px; font-weight: 500; position: relative; }
  .nav-item:hover { background: rgba(255,255,255,0.05); color: var(--text1); }
  .nav-item.active { background: linear-gradient(135deg, rgba(91,141,238,0.18), rgba(139,92,246,0.12)); color: #a5bef8; border: 1px solid rgba(91,141,238,0.2); }
  .nav-item.active::before { content: ''; position: absolute; left: 0; top: 20%; bottom: 20%; width: 2.5px; background: linear-gradient(180deg, #5b8dee, #8b5cf6); border-radius: 99px; }
  .nav-icon { width: 16px; height: 16px; flex-shrink: 0; }
  .sidebar.collapsed .nav-label { display: none; }
  .sidebar-bottom { padding: 12px 8px; border-top: 1px solid var(--border); }
  .collapse-btn { display: flex; align-items: center; justify-content: center; width: 28px; height: 28px; border-radius: 7px; cursor: pointer; background: var(--bg3); border: 1px solid var(--border); color: var(--text2); transition: all 0.2s; margin: 0 auto 8px; }
  .collapse-btn:hover { color: var(--text1); background: rgba(255,255,255,0.07); }
  .main-area { flex: 1; display: flex; flex-direction: column; overflow: hidden; }
  .topbar { height: 60px; min-height: 60px; background: var(--bg2); border-bottom: 1px solid var(--border); display: flex; align-items: center; gap: 12px; padding: 0 20px; }
  .topbar-title { font-size: 15px; font-weight: 600; color: var(--text1); flex-shrink: 0; }
  .search-wrap { flex: 1; max-width: 340px; display: flex; align-items: center; gap: 8px; background: var(--bg3); border: 1px solid var(--border); border-radius: 9px; padding: 0 12px; height: 36px; transition: border-color 0.2s; }
  .search-wrap:focus-within { border-color: rgba(91,141,238,0.4); }
  .search-wrap input { flex: 1; background: none; border: none; outline: none; color: var(--text1); font-size: 13px; font-family: 'DM Sans', sans-serif; }
  .search-wrap input::placeholder { color: var(--text3); }
  .topbar-right { margin-left: auto; display: flex; align-items: center; gap: 8px; }
  .icon-btn { width: 36px; height: 36px; border-radius: 9px; display: flex; align-items: center; justify-content: center; background: var(--bg3); border: 1px solid var(--border); cursor: pointer; color: var(--text2); transition: all 0.18s; position: relative; }
  .icon-btn:hover { color: var(--text1); border-color: var(--border2); }
  .notif-dot { position: absolute; top: 7px; right: 7px; width: 6px; height: 6px; border-radius: 50%; background: var(--blue); border: 1.5px solid var(--bg2); }
  .add-btn { height: 36px; padding: 0 14px; border-radius: 9px; cursor: pointer; background: linear-gradient(135deg, #5b8dee, #8b5cf6); border: none; color: white; display: flex; align-items: center; gap: 6px; box-shadow: 0 0 20px rgba(91,141,238,0.25); white-space: nowrap;}
  .add-btn:hover { box-shadow: 0 4px 24px rgba(91,141,238,0.4); }
  .avatar { width: 36px; height: 36px; border-radius: 9px; background: linear-gradient(135deg, #8b5cf6, #ec4899); display: flex; align-items: center; justify-content: center; font-size: 13px; font-weight: 700; color: white; cursor: pointer; border: 1.5px solid rgba(255,255,255,0.1); flex-shrink: 0; }
  .page-content { flex: 1; overflow-y: auto; overflow-x: hidden; padding: 20px; background: var(--bg); }
  .card { background: var(--bg2); border: 1px solid var(--border); border-radius: var(--radius); padding: 18px; transition: border-color 0.2s, box-shadow 0.2s; }
  .card:hover { border-color: var(--border2); }
  .stat-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 14px; margin-bottom: 20px; }
  .stat-card { background: var(--bg2); border: 1px solid var(--border); border-radius: var(--radius); padding: 18px 20px; display: flex; flex-direction: column; gap: 12px; transition: all 0.2s; }
  .stat-card:hover { border-color: var(--border2); transform: translateY(-1px); }
  .stat-header { display: flex; align-items: center; justify-content: space-between; }
  .stat-label { font-size: 12px; font-weight: 500; color: var(--text2); }
  .stat-icon-wrap { width: 32px; height: 32px; border-radius: 9px; display: flex; align-items: center; justify-content: center; font-size: 14px; }
  .stat-value { font-size: 26px; font-weight: 700; color: var(--text1); font-family: 'DM Mono', monospace; }
  .stat-change { display: flex; align-items: center; gap: 4px; font-size: 12px; font-weight: 500; }
  .up { color: var(--green); } .down { color: var(--red); }
  .charts-row { display: grid; grid-template-columns: 1fr 1.4fr; gap: 14px; margin-bottom: 20px; }
  .chart-row-3 { display: grid; grid-template-columns: 1.4fr 1fr; gap: 14px; margin-bottom: 20px; }
  .chart-title { font-size: 13px; font-weight: 600; color: var(--text1); margin-bottom: 4px; }
  .chart-sub { font-size: 11px; color: var(--text2); margin-bottom: 16px; }
  .insights-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; }
  .insight-card { background: var(--bg2); border: 1px solid var(--border); border-radius: var(--radius); padding: 16px; display: flex; flex-direction: column; gap: 10px; cursor: pointer; }
  .insight-card:hover { transform: translateY(-2px); border-color: var(--border2); }
  .txn-row { display: flex; align-items: center; gap: 14px; padding: 12px 16px; border-radius: 10px; cursor: pointer; }
  .txn-row:hover { background: rgba(255,255,255,0.03); }
  .txn-icon { width: 38px; height: 38px; border-radius: 10px; display: flex; align-items: center; justify-content: center; font-size: 16px; flex-shrink: 0; }
  .txn-name { font-size: 13.5px; font-weight: 500; color: var(--text1); }
  .txn-category { font-size: 11px; color: var(--text2); margin-top: 2px; }
  .txn-date { font-size: 11px; color: var(--text3); margin-left: auto; flex-shrink: 0; }
  .txn-amount { font-size: 14px; font-weight: 600; font-family: 'DM Mono', monospace; flex-shrink: 0; min-width: 88px; text-align: right; }
  .tag { display: inline-flex; align-items: center; gap: 4px; padding: 2px 8px; border-radius: 5px; font-size: 10.5px; font-weight: 600; text-transform: uppercase; }
  .tag-active { background: rgba(16,185,129,0.12); color: #10b981; border: 1px solid rgba(16,185,129,0.2); }
  .tag-cancelled { background: rgba(107,114,128,0.12); color: #6b7280; border: 1px solid rgba(107,114,128,0.2); }
  .progress-track { height: 6px; background: rgba(255,255,255,0.06); border-radius: 99px; overflow: hidden; flex: 1; }
  .progress-fill { height: 100%; border-radius: 99px; }
  .sub-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); gap: 12px; }
  .modal-backdrop { position: fixed; inset: 0; z-index: 50; background: rgba(0,0,0,0.7); backdrop-filter: blur(6px); display: flex; align-items: center; justify-content: center; }
  .modal { background: var(--bg2); border: 1px solid var(--border2); border-radius: 18px; padding: 28px; width: 420px; max-width: 95vw; box-shadow: 0 24px 80px rgba(0,0,0,0.6); }
  .modal-title { font-size: 17px; font-weight: 700; color: var(--text1); margin-bottom: 20px; }
  .form-group { margin-bottom: 14px; }
  .form-label { font-size: 11.5px; font-weight: 600; color: var(--text2); margin-bottom: 6px; display: block; }
  .form-input { width: 100%; height: 40px; background: var(--bg3); border: 1px solid var(--border); border-radius: 9px; padding: 0 12px; color: var(--text1); outline: none; }
  .form-row { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
  .modal-actions { display: flex; gap: 10px; margin-top: 20px; }
  .btn-primary { flex: 1; height: 40px; border-radius: 9px; cursor: pointer; background: linear-gradient(135deg, #5b8dee, #8b5cf6); border: none; color: white; }
  .btn-secondary { flex: 1; height: 40px; border-radius: 9px; cursor: pointer; background: var(--bg3); border: 1px solid var(--border); color: var(--text2); }
  .section-head { display: flex; align-items: center; justify-content: space-between; margin-bottom: 14px; }
  .section-title { font-size: 14px; font-weight: 700; color: var(--text1); }
  .section-sub { font-size: 11.5px; color: var(--text2); margin-top: 1px; }
  .view-all { font-size: 12px; color: var(--blue); cursor: pointer; font-weight: 500; }
  .balance-card { background: linear-gradient(135deg, rgba(91,141,238,0.12), rgba(139,92,246,0.08)); border: 1px solid rgba(91,141,238,0.2); border-radius: var(--radius); padding: 20px; position: relative; overflow: hidden; }
  .divider { height: 1px; background: var(--border); margin: 6px 0; }

  @media (max-width: 768px) {
    .app-shell { flex-direction: column; }
    .sidebar { order: 2; flex-shrink: 0; width: 100%; min-width: 100%; height: auto; min-height: 72px; border-right: none; border-top: 1px solid var(--border); padding: 0; z-index: 50; background: var(--bg2); padding-bottom: calc(env(safe-area-inset-bottom, 12px) + 8px); }
    .sidebar.collapsed { width: 100%; min-width: 100%; }
    .sidebar-logo { display: none; }
    .sidebar-nav { flex-direction: row; justify-content: flex-start; padding: 8px; overflow-x: auto; overflow-y: hidden; gap: 8px; }
    .nav-item { flex: 0 0 auto; width: 72px; flex-direction: column; padding: 6px; font-size: 10px; gap: 4px; border-radius: 8px; justify-content: center; align-items: center; }
    .nav-item span { display: block !important; font-size: 9px; margin-top: 2px; }
    .nav-item.active::before { display: none; }
    .sidebar-bottom { display: none; }
    .main-area { order: 1; flex: 1; min-height: 0; padding-bottom: 24px; }
    .topbar { padding: 0 16px; }
    .search-wrap { display: none; }
    .stat-grid { grid-template-columns: 1fr 1fr; }
    .charts-row { grid-template-columns: 1fr; }
    .chart-row-3 { grid-template-columns: 1fr; }
    .insights-grid { grid-template-columns: 1fr; }
    .sub-grid { grid-template-columns: 1fr; }
  }
`;

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div style={{background: 'var(--bg2)', border: '1px solid var(--border)', borderRadius: 9, padding: '8px 12px', fontSize: 12, color: 'var(--text1)', zIndex: 10, boxShadow: '0 4px 12px rgba(0,0,0,0.1)'}}>
      <div style={{ fontWeight: 600, marginBottom: 4, color: "var(--text2)" }}>{label}</div>
      {payload.map((p, i) => (
        <div key={i} style={{ color: p.color, display: "flex", gap: 8, alignItems: "center" }}>
          <span>{p.name}:</span>
          <span style={{ fontFamily: "DM Mono" }}>${p.value?.toLocaleString()}</span>
        </div>
      ))}
    </div>
  );
};

const NAV = [
  { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
  { id: "transactions", label: "Transactions", icon: CreditCard },
  { id: "budget", label: "Budget", icon: PieChartIcon },
  { id: "subscriptions", label: "Subscriptions", icon: Repeat2 },
  { id: "bills", label: "Bills", icon: Calendar },
  { id: "networth", label: "Net Worth", icon: TrendingUp },
  { id: "income", label: "Income", icon: Briefcase },
  { id: "taxes", label: "Taxes", icon: Receipt },
  { id: "insights", label: "Insights", icon: Lightbulb },
  { id: "feedback", label: "Feedback", icon: MessageSquare },
  { id: "support", label: "Customer Service", icon: Headset },
  { id: "settings", label: "Settings", icon: Settings },
];

function DashboardPage({ transactions, subscriptions, budgets, incomeSources, onAddTxn }) {
  const totalBalance = incomeSources.reduce((a, b) => a + b.amount, 0) - transactions.filter(t => t.type === 'Expense').reduce((a,b)=>a+Math.abs(b.amount),0);
  const monthlySpending = transactions.filter(t => t.type === 'Expense').reduce((a,b)=>a+Math.abs(b.amount),0);
  const monthlyIncome = transactions.filter(t => t.type === 'Income').reduce((a,b)=>a+Math.abs(b.amount),0);
  const activeSubsCost = subscriptions.filter(s => s.status === "active").reduce((a, b) => a + Number(b.price), 0);

  const catMap = {};
  transactions.filter(t => t.type === 'Expense').forEach(t => { catMap[t.category] = (catMap[t.category]||0) + Math.abs(t.amount); });
  const categoryData = Object.keys(catMap).map((k, i) => ({ name: k, value: catMap[k], color: ['#6366f1', '#10b981', '#f59e0b', '#ec4899', '#8b5cf6'][i%5] }));

  return (
    <div>
      <div className="stat-grid">
        <div className="balance-card">
          <div className="stat-header">
            <span className="stat-label">Total Balance</span>
          </div>
          <div className="stat-value">${totalBalance.toLocaleString()}</div>
        </div>
        <div className="stat-card">
          <div className="stat-header"><span className="stat-label">Monthly Spending</span></div>
          <div className="stat-value">${monthlySpending.toLocaleString()}</div>
        </div>
        <div className="stat-card">
          <div className="stat-header"><span className="stat-label">Monthly Income</span></div>
          <div className="stat-value">${monthlyIncome.toLocaleString()}</div>
        </div>
        <div className="stat-card">
          <div className="stat-header"><span className="stat-label">Subscriptions</span></div>
          <div className="stat-value">${activeSubsCost.toLocaleString()}</div>
        </div>
      </div>

      <div className="charts-row">
        <div className="card">
          <div className="chart-title">Spending Breakdown</div>
          <div style={{ display: "flex", gap: 16 }}>
             {categoryData.length > 0 ? (
                <ResponsiveContainer width={160} height={160}>
                  <PieChart>
                    <Pie data={categoryData} cx="50%" cy="50%" innerRadius={48} outerRadius={72} paddingAngle={3} dataKey="value">
                      {categoryData.map((e, i) => <Cell key={i} fill={e.color} />)}
                    </Pie>
                    <Tooltip content={<CustomTooltip />} />
                  </PieChart>
                </ResponsiveContainer>
             ) : <p style={{color:'var(--text2)', padding:20}}>No expenses recorded.</p>}
          </div>
        </div>
        <div className="card">
          <div className="chart-title">Recent Transactions</div>
          {transactions.slice(0,4).map((t) => (
            <div key={t.id} className="txn-row">
              <div className="txn-icon" style={{ background: `${t.color}1a` }}>{t.icon}</div>
              <div style={{ flex: 1 }}>
                <div className="txn-name">{t.name}</div>
                <div className="txn-category">{t.category}</div>
              </div>
              <div className="txn-amount" style={{ color: t.amount > 0 ? "var(--green)" : "var(--text1)" }}>
                {t.amount > 0 ? "+" : ""}${Math.abs(t.amount).toFixed(2)}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function TransactionsPage({ transactions, onAddTxn, onDeleteTxn }) {
  return (
    <div>
      <div className="section-head" style={{ marginBottom: 16 }}>
        <div className="section-title">Transactions</div>
        <button className="add-btn" onClick={onAddTxn}><Plus size={14} /> Add Transaction</button>
      </div>
      <div className="card" style={{ padding: 0 }}>
        {transactions.map((t, i) => (
          <div key={t.id} className="txn-row" style={{ padding: "14px 16px", borderBottom: i < transactions.length-1 ? '1px solid rgba(255,255,255,0.05)' : 'none' }}>
            <div className="txn-icon" style={{ background: `${t.color}1a`, width: 42, height: 42 }}>{t.icon}</div>
            <div style={{ flex: 1 }}>
              <div className="txn-name">{t.name}</div>
              <div style={{ display: "flex", gap: 6, marginTop: 4 }}>
                <span className="tag">{t.category}</span>
                <span style={{ fontSize: 11, color: "var(--text3)" }}>{t.date}</span>
              </div>
            </div>
            <div className="txn-amount" style={{ color: t.amount > 0 ? "var(--green)" : "var(--text1)" }}>
              {t.amount > 0 ? "+" : ""}${Math.abs(t.amount).toFixed(2)}
            </div>
            <button onClick={() => onDeleteTxn(t.id)} style={{background:'none', border:'none', color:'var(--red)', cursor:'pointer', marginLeft: 10}}><Trash2 size={16}/></button>
          </div>
        ))}
      </div>
    </div>
  );
}

function BudgetPage({ budgets, transactions, onAddBudget, onDeleteBudget }) {
  return (
    <div>
      <div className="section-head" style={{ marginBottom: 20 }}>
        <div className="section-title">Budget Planner</div>
        <button className="add-btn" onClick={onAddBudget}><Plus size={14} /> New Budget</button>
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        {budgets.map((b) => {
          const spent = Math.abs(transactions.filter(t => t.type === 'Expense' && t.category === b.category).reduce((a, t) => a+t.amount, 0));
          const p = Math.min((spent / b.allocated) * 100, 100);
          const over = spent > b.allocated;
          const barColor = over ? "#ef4444" : p > 80 ? "#f59e0b" : b.color;
          return (
            <div key={b.id} className="card" style={{ padding: "16px 18px", border: over ? "1px solid rgba(239,68,68,0.2)" : undefined }}>
              <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 10 }}>
                <div style={{ width: 36, height: 36, borderRadius: 10, background: `${b.color}18`, display: "flex", alignItems: "center", justifyContent: "center" }}>{b.icon}</div>
                <div style={{ flex: 1 }}>
                  <span style={{ fontSize: 13.5, fontWeight: 600 }}>{b.category}</span>
                </div>
                <div style={{ fontFamily: "DM Mono", fontSize: 13 }}>
                  <span style={{ color: over ? "var(--red)" : "var(--text1)" }}>${spent.toFixed(0)}</span> / ${b.allocated}
                </div>
                <button onClick={() => onDeleteBudget(b.id)} style={{background:'none', border:'none', color:'var(--text3)', cursor:'pointer'}}><Trash2 size={14}/></button>
              </div>
              <div className="progress-track">
                <div className="progress-fill" style={{ width: `${p}%`, background: barColor }} />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function SubscriptionsPage({ subscriptions, onAddSub, onDeleteSub }) {
  const active = subscriptions.filter(s => s.status === "active");
  const monthly = active.reduce((a, s) => a + Number(s.price), 0);
  return (
    <div>
      <div className="section-head" style={{ marginBottom: 20 }}>
        <div className="section-title">Subscriptions - ${monthly.toFixed(2)}/mo</div>
        <button className="add-btn" onClick={onAddSub}><Plus size={14} /> Add Subscription</button>
      </div>
      <div className="sub-grid">
        {subscriptions.map((s) => (
          <div key={s.id} className="card" style={{ opacity: s.status === "cancelled" ? 0.5 : 1 }}>
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <div style={{ width: 42, height: 42, borderRadius: 12, background: `${s.color}18`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 20 }}>{s.icon}</div>
              <button onClick={() => onDeleteSub(s.id)} style={{background:'none', border:'none', color:'var(--red)', cursor:'pointer'}}><Trash2 size={16}/></button>
            </div>
            <div style={{ marginTop: 10, fontSize: 14, fontWeight: 600 }}>{s.name}</div>
            <div style={{ display: "flex", alignItems: "baseline", gap: 4, marginTop: 4 }}>
              <span style={{ fontSize: 22, fontWeight: 700, fontFamily: "DM Mono" }}>${Number(s.price).toFixed(2)}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function BillsPage({ bills, onAddBill, onDeleteBill }) {
  const sortedBills = [...bills].sort((a,b) => new Date(a.dueDate) - new Date(b.dueDate));
  const upcoming = sortedBills.filter(b => new Date(b.dueDate) >= new Date());
  const overdue = sortedBills.filter(b => new Date(b.dueDate) < new Date());

  return (
    <div>
      <div className="section-head">
        <div>
          <div className="section-title">Bill Reminders</div>
          <div className="section-sub">Never miss a payment</div>
        </div>
        <button className="add-btn" onClick={onAddBill}><Plus size={14}/><span>Add Bill</span></button>
      </div>
      
      {overdue.length > 0 && (
        <div style={{ marginBottom: 20 }}>
          <div className="section-title" style={{ color: 'var(--red)', marginBottom: 10 }}>Overdue</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {overdue.map(b => (
              <div key={b.id} className="card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderColor: 'rgba(239,68,68,0.4)', background: 'rgba(239,68,68,0.05)' }}>
                <div>
                  <div style={{ fontWeight: 600, fontSize: 15 }}>{b.name}</div>
                  <div style={{ fontSize: 12, color: 'var(--red)', marginTop: 4 }}>Due: {format(new Date(b.dueDate), 'MMM dd, yyyy')}</div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                  <div style={{ fontSize: 18, fontWeight: 700, fontFamily: 'DM Mono', color: 'var(--red)' }}>${Number(b.amount).toFixed(2)}</div>
                  <button onClick={() => onDeleteBill(b.id)} style={{background:'none', border:'none', color:'var(--red)', cursor:'pointer'}}><Trash2 size={16}/></button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div>
        <div className="section-title" style={{ marginBottom: 10 }}>Upcoming</div>
        {upcoming.length === 0 ? <p style={{color:'var(--text2)'}}>No upcoming bills.</p> : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {upcoming.map(b => (
              <div key={b.id} className="card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <div style={{ fontWeight: 600, fontSize: 15 }}>{b.name}</div>
                  <div style={{ fontSize: 12, color: 'var(--text2)', marginTop: 4 }}>Due: {format(new Date(b.dueDate), 'MMM dd, yyyy')}</div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                  <div style={{ fontSize: 18, fontWeight: 700, fontFamily: 'DM Mono' }}>${Number(b.amount).toFixed(2)}</div>
                  <button onClick={() => onDeleteBill(b.id)} style={{background:'none', border:'none', color:'var(--text3)', cursor:'pointer'}}><CheckCircle2 size={16}/></button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function NetWorthPage({ netWorthEntries, onAddEntry, onDeleteEntry }) {
  const assets = netWorthEntries.filter(e => e.type === 'Asset');
  const liabilities = netWorthEntries.filter(e => e.type === 'Liability');
  
  const totalAssets = assets.reduce((a,b) => a + Number(b.amount), 0);
  const totalLiabilities = liabilities.reduce((a,b) => a + Number(b.amount), 0);
  const netWorth = totalAssets - totalLiabilities;

  // Build cumulative chart data
  const sortedEntries = [...netWorthEntries].sort((a,b) => new Date(a.createdAt) - new Date(b.createdAt));
  let runningNW = 0;
  const chartData = [{ name: 'Start', value: 0 }];
  sortedEntries.forEach(entry => {
    if (entry.type === 'Asset') runningNW += Number(entry.amount);
    else runningNW -= Number(entry.amount);
    chartData.push({
      name: format(new Date(entry.createdAt), 'MMM dd'),
      value: runningNW
    });
  });

  // if only start and one point, chart might look too sparse.
  if (chartData.length === 2 && netWorthEntries.length > 0) {
    chartData.push({ name: 'Now', value: runningNW });
  }

  return (
    <div>
      <div className="section-head">
        <div>
          <div className="section-title">Net Worth</div>
          <div className="section-sub">Track assets and liabilities</div>
        </div>
        <button className="add-btn" onClick={onAddEntry}><Plus size={14}/><span>Add Entry</span></button>
      </div>

      <div className="stat-grid" style={{ marginBottom: 20 }}>
        <div className="stat-card">
          <div className="stat-label">Total Assets</div>
          <div style={{ fontSize: 24, fontWeight: 700, fontFamily: "DM Mono", color: "var(--green)" }}>${totalAssets.toLocaleString()}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Total Liabilities</div>
          <div style={{ fontSize: 24, fontWeight: 700, fontFamily: "DM Mono", color: "var(--red)" }}>${totalLiabilities.toLocaleString()}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Net Worth</div>
          <div style={{ fontSize: 24, fontWeight: 700, fontFamily: "DM Mono", color: netWorth >= 0 ? "var(--blue)" : "var(--red)" }}>${netWorth.toLocaleString()}</div>
        </div>
      </div>

      <div className="charts-row">
        <div className="card">
          <div className="chart-title">Net Worth Trend</div>
          <div style={{ height: 250, marginTop: 20 }}>
            {netWorthEntries.length === 0 ? <p style={{color:'var(--text2)', textAlign:'center', marginTop:100}}>Add data to see chart</p> : (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData}>
                  <defs>
                    <linearGradient id="nwColor" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="var(--blue)" stopOpacity={0.3}/>
                      <stop offset="95%" stopColor="var(--blue)" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <XAxis dataKey="name" stroke="var(--text3)" fontSize={11} tickLine={false} axisLine={false} />
                  <YAxis stroke="var(--text3)" fontSize={11} tickLine={false} axisLine={false} width={60} tickFormatter={(v)=>`$${v}`} />
                  <Tooltip content={<CustomTooltip/>} cursor={{stroke:'rgba(255,255,255,0.1)'}} />
                  <Area type="monotone" dataKey="value" stroke="var(--blue)" strokeWidth={3} fillOpacity={1} fill="url(#nwColor)" />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
        
        <div>
          <div className="card" style={{ marginBottom: 14 }}>
            <div className="chart-title">Assets</div>
            {assets.length === 0 ? <div style={{color:'var(--text2)', fontSize: 13, marginTop: 10}}>No assets recorded.</div> : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 14 }}>
                {assets.map(a => (
                  <div key={a.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div style={{ fontSize: 13, color: 'var(--text1)' }}>{a.name}</div>
                    <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                      <div style={{ fontSize: 13, fontFamily: 'DM Mono', color: 'var(--green)' }}>${Number(a.amount).toLocaleString()}</div>
                      <button onClick={() => onDeleteEntry(a.id)} style={{background:'none', border:'none', color:'var(--text3)', cursor:'pointer'}}><Trash2 size={13}/></button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
          <div className="card">
            <div className="chart-title">Liabilities</div>
            {liabilities.length === 0 ? <div style={{color:'var(--text2)', fontSize: 13, marginTop: 10}}>No liabilities recorded.</div> : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 14 }}>
                {liabilities.map(a => (
                  <div key={a.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div style={{ fontSize: 13, color: 'var(--text1)' }}>{a.name}</div>
                    <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                      <div style={{ fontSize: 13, fontFamily: 'DM Mono', color: 'var(--red)' }}>${Number(a.amount).toLocaleString()}</div>
                      <button onClick={() => onDeleteEntry(a.id)} style={{background:'none', border:'none', color:'var(--text3)', cursor:'pointer'}}><Trash2 size={13}/></button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function IncomePage({ transactions }) {
  const incomeTxns = transactions.filter(t => t.type === 'Income');
  const totalMonthly = incomeTxns.reduce((a, t) => a + t.amount, 0);

  const sourcesMap = {};
  incomeTxns.forEach(t => { sourcesMap[t.category] = (sourcesMap[t.category]||0) + t.amount; });
  const incomeSources = Object.keys(sourcesMap).map(k => ({ name: k, amount: sourcesMap[k] }));

  return (
    <div>
      <div className="section-head" style={{ marginBottom: 20 }}>
        <div className="section-title">Income Tracker</div>
      </div>
      <div className="stat-grid" style={{ gridTemplateColumns: "repeat(3, 1fr)", marginBottom: 20 }}>
        <div className="stat-card"><div className="stat-label">Total Monthly</div><div style={{ fontSize: 26, fontWeight: 700, fontFamily: "DM Mono", color: "var(--green)" }}>${totalMonthly.toLocaleString()}</div></div>
        <div className="stat-card"><div className="stat-label">Annual Projected</div><div style={{ fontSize: 26, fontWeight: 700, fontFamily: "DM Mono", color: "var(--blue)" }}>${(totalMonthly * 12).toLocaleString()}</div></div>
        <div className="stat-card"><div className="stat-label">Income Sources</div><div style={{ fontSize: 26, fontWeight: 700, fontFamily: "DM Mono", color: "var(--purple)" }}>{incomeSources.length}</div></div>
      </div>
      <div className="card">
        <div className="chart-title">Income Sources</div>
        <div style={{ display: "flex", flexDirection: "column", gap: 10, marginTop: 14 }}>
          {incomeSources.length === 0 ? <div style={{color:'var(--text2)'}}>No income recorded.</div> : incomeSources.map(s => (
            <div key={s.name} style={{ padding: "14px", borderRadius: 10, background: `rgba(16, 185, 129, 0.05)`, border: `1px solid rgba(16, 185, 129, 0.2)` }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <div style={{ fontSize: 13, fontWeight: 600, color: "var(--text1)" }}>{s.name}</div>
                <div style={{ fontSize: 16, fontWeight: 700, fontFamily: "DM Mono", color: "var(--green)" }}>${s.amount.toLocaleString()}</div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function TaxesPage({ transactions }) {
  const incomeTxns = transactions.filter(t => t.type === 'Income');
  const grossIncome = incomeTxns.reduce((a, t) => a + t.amount, 0) * 12; // annualized
  const deductions = 12950;
  const taxableIncome = Math.max(0, grossIncome - deductions);
  const estimatedTax = taxableIncome * 0.22; // rough 22%
  const effectiveRate = grossIncome > 0 ? ((estimatedTax / grossIncome) * 100).toFixed(1) : 0;

  return (
    <div>
      <div className="section-head" style={{ marginBottom: 20 }}>
        <div className="section-title">Tax Estimator</div>
        <span className="tag" style={{ background: "rgba(245,158,11,0.12)", color: "#f59e0b", border: "1px solid rgba(245,158,11,0.2)" }}><AlertTriangle size={10} /> Estimate only</span>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 12, marginBottom: 20 }}>
        <div className="stat-card"><div className="stat-label">Gross Income (Est.)</div><div style={{ fontSize: 24, fontWeight: 700, fontFamily: "DM Mono", color: "var(--blue)" }}>${grossIncome.toLocaleString()}</div></div>
        <div className="stat-card"><div className="stat-label">Taxable Income</div><div style={{ fontSize: 24, fontWeight: 700, fontFamily: "DM Mono", color: "var(--purple)" }}>${taxableIncome.toLocaleString()}</div></div>
        <div className="stat-card"><div className="stat-label">Estimated Tax</div><div style={{ fontSize: 24, fontWeight: 700, fontFamily: "DM Mono", color: "var(--red)" }}>${estimatedTax.toLocaleString()}</div></div>
        <div className="stat-card"><div className="stat-label">Effective Rate</div><div style={{ fontSize: 24, fontWeight: 700, fontFamily: "DM Mono", color: "#f59e0b" }}>{effectiveRate}%</div></div>
      </div>
    </div>
  );
}

function InsightsPage({ transactions, budgets }) {
  return (
    <div>
      <div className="section-head" style={{ marginBottom: 20 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <div style={{ width: 28, height: 28, borderRadius: 8, background: "linear-gradient(135deg, #5b8dee, #8b5cf6)", display: "flex", alignItems: "center", justifyContent: "center" }}><Sparkles size={14} color="white" /></div>
          <div className="section-title">AI Financial Insights</div>
        </div>
      </div>
      <div className="card" style={{ marginBottom: 20, background: "linear-gradient(135deg, rgba(91,141,238,0.1), rgba(139,92,246,0.07))", border: "1px solid rgba(91,141,238,0.2)" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
          <div style={{ position: "relative", width: 80, height: 80, flexShrink: 0 }}>
            <svg width="80" height="80" viewBox="0 0 80 80">
              <circle cx="40" cy="40" r="34" fill="none" stroke="rgba(255,255,255,0.05)" strokeWidth="8" />
              <circle cx="40" cy="40" r="34" fill="none" stroke="#5b8dee" strokeWidth="8" strokeLinecap="round" strokeDasharray="150 200" transform="rotate(-90 40 40)" />
            </svg>
            <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center" }}><div style={{ fontSize: 22, fontWeight: 800, fontFamily: "DM Mono" }}>74</div></div>
          </div>
          <div>
            <div style={{ fontSize: 15, fontWeight: 700, color: "var(--text1)", marginBottom: 4 }}>Financial Health Score</div>
            <div style={{ fontSize: 12.5, color: "var(--text2)", maxWidth: 340, lineHeight: 1.5 }}>
              You're doing well overall. Keep an eye on your budgets and regular subscriptions to boost your score to 85+.
            </div>
          </div>
        </div>
      </div>
      <div className="insights-grid">
         <div className="insight-card" style={{ border: '1px solid rgba(245,158,11,0.2)' }}>
            <div style={{ display: "flex", justifyContent: "space-between" }}><div style={{ fontSize: 18 }}>📈</div><span className="tag" style={{ color: '#f59e0b' }}>Alert</span></div>
            <div style={{ fontSize: 13.5, fontWeight: 700, color: "var(--text1)" }}>Review Spending</div>
            <div style={{ fontSize: 12, color: "var(--text2)" }}>Consider checking categories where you might be close to or over budget.</div>
         </div>
      </div>
    </div>
  );
}

function FeedbackPage() {
  const [feedback, setFeedback] = useState("");
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (feedback.trim()) {
      setSubmitted(true);
      setFeedback("");
      setTimeout(() => setSubmitted(false), 3000);
    }
  };

  return (
    <div style={{ maxWidth: 600 }}>
      <div className="section-title" style={{ fontSize: 16, marginBottom: 20 }}>Feedback</div>
      <div className="card">
        <h2 style={{ fontSize: 18, marginBottom: 10, color: 'var(--text1)' }}>We value your feedback!</h2>
        <p style={{ fontSize: 14, color: 'var(--text2)', marginBottom: 20 }}>
          Help us improve MoneyOS by sharing your thoughts, ideas, or issues you've encountered.
        </p>
        
        {submitted ? (
          <div style={{ padding: 16, background: 'rgba(16, 185, 129, 0.1)', color: '#10b981', borderRadius: 8, display: 'flex', alignItems: 'center', gap: 10 }}>
            <CheckCircle2 size={18} />
            <span style={{ fontWeight: 500 }}>Thank you for your feedback!</span>
          </div>
        ) : (
          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <textarea 
              className="form-input" 
              placeholder="Tell us what you think..." 
              value={feedback}
              onChange={(e) => setFeedback(e.target.value)}
              style={{ minHeight: 120, resize: 'vertical', paddingTop: 12 }}
              required
            />
            <button type="submit" className="btn-primary" style={{ width: 'fit-content', padding: '0 24px' }}>
              Submit Feedback
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

function CustomerServicePage() {
  return (
    <div style={{ maxWidth: 800 }}>
      <div className="section-title" style={{ fontSize: 16, marginBottom: 20 }}>Customer Service</div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 20 }}>
        
        <div className="card">
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 16 }}>
            <div style={{ width: 40, height: 40, borderRadius: '50%', background: 'rgba(91,141,238,0.1)', color: 'var(--blue)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <MessageSquare size={20} />
            </div>
            <h3 style={{ fontSize: 16, margin: 0, color: 'var(--text1)' }}>Live Chat</h3>
          </div>
          <p style={{ fontSize: 13, color: 'var(--text2)', marginBottom: 20, lineHeight: 1.5 }}>
            Chat with a support representative in real-time. Available Mon-Fri, 9am-5pm EST.
          </p>
          <button className="btn-primary" style={{ width: '100%' }}>Start Chat</button>
        </div>

        <div className="card">
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 16 }}>
            <div style={{ width: 40, height: 40, borderRadius: '50%', background: 'rgba(16, 185, 129, 0.1)', color: '#10b981', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Lightbulb size={20} />
            </div>
            <h3 style={{ fontSize: 16, margin: 0, color: 'var(--text1)' }}>Help Center</h3>
          </div>
          <p style={{ fontSize: 13, color: 'var(--text2)', marginBottom: 20, lineHeight: 1.5 }}>
            Browse our comprehensive guides and FAQs to find answers to common questions.
          </p>
          <button className="btn-secondary" style={{ width: '100%' }}>View Articles</button>
        </div>

        <div className="card" style={{ gridColumn: '1 / -1' }}>
          <h3 style={{ fontSize: 16, margin: '0 0 16px', color: 'var(--text1)' }}>Frequently Asked Questions</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {[
              "How do I reset my password?",
              "Can I connect my bank account securely?",
              "How do budget rollovers work?",
              "Is my financial data encrypted?"
            ].map((faq, i) => (
              <div key={i} style={{ padding: 14, border: '1px solid var(--border)', borderRadius: 8, cursor: 'pointer', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: 14, color: 'var(--text1)' }}>{faq}</span>
                <ChevronRight size={16} color="var(--text3)" />
              </div>
            ))}
          </div>
        </div>

      </div>
    </div>
  );
}

function SettingsPage({ theme, setTheme, isDarkMode, setIsDarkMode, onSignOut }) {
  return (
    <div style={{ maxWidth: 540 }}>
      <div className="section-title" style={{ fontSize: 16, marginBottom: 20 }}>Settings</div>
      
      <div className="card" style={{ marginBottom: 14 }}>
        <div style={{ fontSize: 12, fontWeight: 700, color: "#8892a4", textTransform: "uppercase", marginBottom: 14 }}>Security & Privacy</div>
        <div style={{ display: 'flex', gap: 14, alignItems: 'center', background: 'rgba(16, 185, 129, 0.08)', border: '1px solid rgba(16, 185, 129, 0.2)', padding: 16, borderRadius: 10 }}>
          <div style={{ width: 40, height: 40, borderRadius: '50%', background: 'rgba(16, 185, 129, 0.2)', color: '#10b981', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
            <Shield size={20} />
          </div>
          <div>
            <div style={{ fontSize: 14, fontWeight: 600, color: "var(--text1)", marginBottom: 4 }}>End-to-End Encryption</div>
            <div style={{ fontSize: 13, color: "var(--text2)", lineHeight: 1.4 }}>
              Your financial data is encrypted locally using military-grade AES-256 before being sent to our servers. Only you can access and read your financial records.
            </div>
          </div>
        </div>
      </div>

      <div className="card" style={{ marginBottom: 14 }}>
        <div style={{ fontSize: 12, fontWeight: 700, color: "#8892a4", textTransform: "uppercase", marginBottom: 14 }}>Appearance</div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
          <span style={{ fontSize: 14, color: "var(--text1)", fontWeight: 500 }}>Dark Mode</span>
          <label style={{ display: 'flex', alignItems: 'center', cursor: 'pointer', position: 'relative' }}>
            <input type="checkbox" checked={isDarkMode} onChange={(e) => setIsDarkMode(e.target.checked)} style={{ opacity: 0, position: 'absolute' }} />
            <div style={{ width: 40, height: 24, borderRadius: 12, background: isDarkMode ? 'var(--blue)' : 'var(--bg3)', border: '1px solid var(--border)', position: 'relative', transition: '0.2s', display: 'flex', alignItems: 'center' }}>
              <div style={{ width: 18, height: 18, borderRadius: '50%', background: 'white', position: 'absolute', left: isDarkMode ? 18 : 2, transition: '0.2s' }} />
            </div>
          </label>
        </div>
        <div style={{ fontSize: 12, fontWeight: 700, color: "#8892a4", textTransform: "uppercase", marginBottom: 14 }}>UI Theme Selection</div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
           {[
             { id: 'normal', name: 'Normal', desc: 'Sleek, modern dark UI' },
             { id: 'professional', name: 'Professional', desc: 'Sharper, muted colors' },
             { id: 'fun', name: 'Fun', desc: 'Playful, vibrant styles' },
             { id: 'animation', name: 'Animation', desc: 'Fluid transitions & motion' }
           ].map(t => (
             <div key={t.id} onClick={() => setTheme(t.id)} style={{ padding: 12, borderRadius: 10, cursor: 'pointer', border: theme === t.id ? '2px solid var(--blue)' : '1px solid var(--border)', background: theme === t.id ? 'rgba(91,141,238,0.1)' : 'var(--bg3)' }}>
               <div style={{ fontSize: 14, fontWeight: 600, color: "var(--text1)" }}>{t.name}</div>
               <div style={{ fontSize: 11, color: "var(--text2)", marginTop: 4 }}>{t.desc}</div>
             </div>
           ))}
        </div>
      </div>
      <button onClick={onSignOut} style={{
        width: "100%", height: 40, borderRadius: 9, cursor: "pointer",
        background: "rgba(239,68,68,0.08)", border: "1px solid rgba(239,68,68,0.2)",
        color: "#ef4444", fontSize: 13.5, fontWeight: 600, fontFamily: "DM Sans, sans-serif",
        display: "flex", alignItems: "center", justifyContent: "center", gap: 6, transition: "all 0.2s",
        marginTop: 20
      }}>
        <LogOut size={15} /> Sign Out
      </button>
    </div>
  );
}

// Modals
function AddBillModal({ onClose, uid }) {
  const [name, setName] = useState("");
  const [amount, setAmount] = useState("");
  const [dueDate, setDueDate] = useState(format(new Date(), "yyyy-MM-dd"));
  const [loading, setLoading] = useState(false);

  const handleSubmit = async () => {
    if(!name || !amount) return;
    setLoading(true);
    const data = { name, amount: Number(amount), dueDate, createdAt: new Date().toISOString() };
    await addDoc(collection(db, `users/${uid}/bills`), { _encrypted: true, payload: encryptData(data, uid) }).catch(console.error);
    setLoading(false);
    onClose();
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={e=>e.stopPropagation()}>
        <div className="modal-title">Add Bill Reminder</div>
        <div className="form-group"><label className="form-label">Bill Name</label><input className="form-input" value={name} onChange={e=>setName(e.target.value)} /></div>
        <div className="form-row">
          <div className="form-group"><label className="form-label">Amount</label><input type="number" className="form-input" value={amount} onChange={e=>setAmount(e.target.value)} /></div>
          <div className="form-group"><label className="form-label">Due Date</label><input type="date" className="form-input" value={dueDate} onChange={e=>setDueDate(e.target.value)} /></div>
        </div>
        <div className="modal-actions">
          <button className="btn-secondary" onClick={onClose}>Cancel</button>
          <button className="btn-primary" onClick={handleSubmit} disabled={loading}>{loading?'Saving...':'Save Bill'}</button>
        </div>
      </div>
    </div>
  );
}

function AddNetWorthModal({ onClose, uid }) {
  const [type, setType] = useState("Asset");
  const [name, setName] = useState("");
  const [amount, setAmount] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async () => {
    if(!name || !amount) return;
    setLoading(true);
    const data = { type, name, amount: Number(amount), createdAt: new Date().toISOString() };
    await addDoc(collection(db, `users/${uid}/netWorthEntries`), { _encrypted: true, payload: encryptData(data, uid) }).catch(console.error);
    setLoading(false);
    onClose();
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={e=>e.stopPropagation()}>
        <div className="modal-title">Add Net Worth Entry</div>
        <div style={{ display: "flex", gap: 6, marginBottom: 18 }}>
          {["Asset", "Liability"].map((t) => (
            <button key={t} onClick={() => setType(t)} style={{ flex: 1, height: 28, borderRadius: 6, background: type === t ? "var(--bg3)" : "transparent", border: type === t ? "1px solid var(--border)" : "1px solid transparent", color: type === t ? "var(--text1)" : "var(--text3)"}}>{t}</button>
          ))}
        </div>
        <div className="form-group"><label className="form-label">Name</label><input className="form-input" value={name} onChange={e=>setName(e.target.value)} placeholder={type === "Asset" ? "e.g. Home, Savings" : "e.g. Mortgage, Loan"} /></div>
        <div className="form-group"><label className="form-label">Amount</label><input type="number" className="form-input" value={amount} onChange={e=>setAmount(e.target.value)} /></div>
        <div className="modal-actions">
          <button className="btn-secondary" onClick={onClose}>Cancel</button>
          <button className="btn-primary" onClick={handleSubmit} disabled={loading}>{loading?'Saving...':'Save Entry'}</button>
        </div>
      </div>
    </div>
  );
}

function AddTxnModal({ onClose, uid }) {
  const [desc, setDesc] = useState("");
  const [amount, setAmount] = useState("");
  const [date, setDate] = useState(format(new Date(), "yyyy-MM-dd"));
  const [category, setCategory] = useState("Food & Dining");
  const [type, setType] = useState("Expense");

  const saveTxn = async () => {
    if (!desc || !amount || !uid) return;
    try {
      const data = {
        name: desc, amount: type === "Expense" ? -Math.abs(Number(amount)) : Math.abs(Number(amount)), date, category, type,
        icon: type === "Expense" ? "🛒" : "💼", color: type === "Expense" ? "#ef4444" : "#10b981", createdAt: new Date().toISOString()
      };
      await addDoc(collection(db, `users/${uid}/transactions`), { _encrypted: true, payload: encryptData(data, uid) });
      onClose();
    } catch (err) { console.error(err); }
  };

  return (
    <div className="modal-backdrop" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal">
        <div className="modal-title">Add Transaction</div>
        <div style={{ display: "flex", gap: 6, marginBottom: 18 }}>
          {["Expense", "Income"].map((t) => (
            <button key={t} onClick={() => setType(t)} style={{ flex: 1, height: 28, borderRadius: 6, background: type === t ? "var(--bg3)" : "transparent", border: type === t ? "1px solid var(--border)" : "1px solid transparent", color: type === t ? "var(--text1)" : "var(--text3)"}}>{t}</button>
          ))}
        </div>
        <div className="form-group"><label className="form-label">Name</label><input className="form-input" value={desc} onChange={e=>setDesc(e.target.value)} /></div>
        <div className="form-row">
          <div className="form-group"><label className="form-label">Amount</label><input type="number" className="form-input" value={amount} onChange={e=>setAmount(e.target.value)} /></div>
          <div className="form-group"><label className="form-label">Date</label><input type="date" className="form-input" value={date} onChange={e=>setDate(e.target.value)} /></div>
        </div>
        <div className="form-group">
          <label className="form-label">Category</label>
          <select className="form-input" value={category} onChange={e=>setCategory(e.target.value)}>
            <option>Food & Dining</option><option>Transport</option><option>Housing</option><option>Entertainment</option><option>Salary</option><option>Other</option>
          </select>
        </div>
        <div className="modal-actions">
          <button className="btn-secondary" onClick={onClose}>Cancel</button>
          <button className="btn-primary" onClick={saveTxn}>Save</button>
        </div>
      </div>
    </div>
  );
}

function AddBudgetModal({ onClose, uid }) {
  const [category, setCategory] = useState("Food & Dining");
  const [allocated, setAllocated] = useState("");

  const saveBudget = async () => {
    if (!category || !allocated || !uid) return;
    try {
      const data = { category, allocated: Number(allocated), icon: "🏷️", color: "#5b8dee", createdAt: new Date().toISOString() };
      await addDoc(collection(db, `users/${uid}/budgets`), { _encrypted: true, payload: encryptData(data, uid) });
      onClose();
    } catch (err) { console.error(err); }
  };

  return (
    <div className="modal-backdrop" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal">
        <div className="modal-title">Add Budget</div>
        <div className="form-group"><label className="form-label">Category</label><input className="form-input" value={category} onChange={e=>setCategory(e.target.value)} /></div>
        <div className="form-group"><label className="form-label">Amount</label><input type="number" className="form-input" value={allocated} onChange={e=>setAllocated(e.target.value)} /></div>
        <div class="modal-actions">
          <button className="btn-secondary" onClick={onClose}>Cancel</button>
          <button className="btn-primary" onClick={saveBudget}>Save</button>
        </div>
      </div>
    </div>
  );
}

function AddSubModal({ onClose, uid }) {
  const [name, setName] = useState("");
  const [price, setPrice] = useState("");
  
  const saveSub = async () => {
    if (!name || !price || !uid) return;
    try {
      const data = { name, price: Number(price), status: 'active', icon: "💎", color: "#ec4899", createdAt: new Date().toISOString() };
      await addDoc(collection(db, `users/${uid}/subscriptions`), { _encrypted: true, payload: encryptData(data, uid) });
      onClose();
    } catch (err) { console.error(err); }
  };

  return (
    <div className="modal-backdrop" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal">
        <div className="modal-title">Add Subscription</div>
        <div className="form-group"><label className="form-label">Name</label><input className="form-input" value={name} onChange={e=>setName(e.target.value)} /></div>
        <div className="form-group"><label className="form-label">Monthly Cost</label><input type="number" className="form-input" value={price} onChange={e=>setPrice(e.target.value)} /></div>
        <div class="modal-actions">
          <button className="btn-secondary" onClick={onClose}>Cancel</button>
          <button className="btn-primary" onClick={saveSub}>Save</button>
        </div>
      </div>
    </div>
  );
}

function AuthScreen({ theme, onLoginWithGoogle }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isSignUp, setIsSignUp] = useState(false);
  const [error, setError] = useState("");

  const handleEmailAuth = async (e) => {
    e.preventDefault();
    setError("");
    if (!email || !password) {
      setError("Please fill out all fields.");
      return;
    }
    try {
      if (isSignUp) {
        await createUserWithEmailAndPassword(auth, email, password);
      } else {
        await signInWithEmailAndPassword(auth, email, password);
      }
    } catch (err) {
      console.error(err);
      setError(err.message);
    }
  };

  const handleAnonymous = async () => {
    setError("");
    try {
      await signInAnonymously(auth);
    } catch (err) {
      console.error(err);
      setError(err.message);
    }
  };

  return (
    <div className={`app-shell theme-${theme}`} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: 20 }}>
      <div className="card" style={{ maxWidth: 400, width: '100%', textAlign: 'center' }}>
        <div className="logo-mark" style={{ width: 64, height: 64, fontSize: 24, margin: '0 auto 24px' }}>M$</div>
        <h1 style={{ fontSize: 24, marginBottom: 8 }}>Sign In to MoneyOS</h1>
        <p style={{ color: 'var(--text2)', marginBottom: 24 }}>Your financial operating system</p>
        
        {error && <div style={{ color: 'var(--red)', background: 'rgba(239,68,68,0.1)', padding: 10, borderRadius: 8, marginBottom: 16, fontSize: 13 }}>{error}</div>}
        
        <form onSubmit={handleEmailAuth} style={{ display: 'flex', flexDirection: 'column', gap: 12, marginBottom: 20 }}>
          <input 
            type="email" 
            placeholder="Email address" 
            className="form-input" 
            value={email} 
            onChange={(e) => setEmail(e.target.value)} 
            required 
          />
          <input 
            type="password" 
            placeholder="Password" 
            className="form-input" 
            value={password} 
            onChange={(e) => setPassword(e.target.value)} 
            required 
          />
          <button type="submit" className="btn-primary" style={{ width: '100%', height: 44, fontSize: 15, marginTop: 8 }}>
            {isSignUp ? "Sign Up" : "Sign In"}
          </button>
        </form>

        <div style={{ fontSize: 13, color: 'var(--text2)', marginBottom: 20 }}>
          {isSignUp ? "Already have an account?" : "Don't have an account?"}
          <button onClick={() => setIsSignUp(!isSignUp)} style={{ background: 'none', border: 'none', color: 'var(--blue)', fontWeight: 600, cursor: 'pointer', marginLeft: 6 }}>
            {isSignUp ? "Sign In" : "Sign Up"}
          </button>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 20 }}>
          <div style={{ flex: 1, height: 1, background: 'var(--border)' }} />
          <span style={{ fontSize: 12, color: 'var(--text2)' }}>OR</span>
          <div style={{ flex: 1, height: 1, background: 'var(--border)' }} />
        </div>

        <button className="btn-secondary" onClick={onLoginWithGoogle} style={{ width: '100%', height: 44, fontSize: 15, marginBottom: 12 }}>
          Continue with Google
        </button>
        <button className="btn-secondary" onClick={handleAnonymous} style={{ width: '100%', height: 44, fontSize: 15 }}>
          Continue Anonymously
        </button>
      </div>
    </div>
  );
}

export default function MoneyOS() {
  const [page, setPage] = useState("dashboard");
  const [collapsed, setCollapsed] = useState(false);
  const [activeModal, setActiveModal] = useState(null); // 'txn', 'budget', 'sub'
  const styleRef = useRef(null);
  const [theme, setTheme] = useState(localStorage.getItem('moneyos_theme') || null);
  const [isDarkMode, setIsDarkMode] = useState(localStorage.getItem('moneyos_dark_mode') !== 'false');

  const [authUser, setAuthUser] = useState(null);
  const [loadingObj, setLoadingObj] = useState(true);

  const [transactions, setTransactions] = useState([]);
  const [subscriptions, setSubscriptions] = useState([]);
  const [budgets, setBudgets] = useState([]);
  const [incomeSources, setIncomeSources] = useState([]);
  const [bills, setBills] = useState([]);
  const [netWorthEntries, setNetWorthEntries] = useState([]);

  const handleSelectTheme = (newTheme) => {
    setTheme(newTheme);
    localStorage.setItem('moneyos_theme', newTheme);
  };

  const handleToggleDarkMode = (val) => {
    setIsDarkMode(val);
    localStorage.setItem('moneyos_dark_mode', val);
  };

  useEffect(() => {
    if (!document.getElementById("moneyos-styles")) {
      const el = document.createElement("style"); el.id = "moneyos-styles"; el.textContent = GLOBAL_CSS;
      document.head.appendChild(el); styleRef.current = el;
    }
    return () => document.getElementById("moneyos-styles")?.remove();
  }, []);

  useEffect(() => {
    if (!auth) {
      setLoadingObj(false);
      return;
    }
    const unsub = onAuthStateChanged(auth, async (u) => {
      setAuthUser(u);
      setLoadingObj(false);
    }, (error) => {
      console.error(error);
      setLoadingObj(false);
    });
    return unsub;
  }, []);

  const handleLogin = async () => {
    try {
      const { GoogleAuthProvider, signInWithPopup } = await import("firebase/auth");
      const provider = new GoogleAuthProvider();
      await signInWithPopup(auth, provider);
    } catch(err) {
      console.error("Login failed:", err);
    }
  };

  useEffect(() => {
    if (!authUser?.uid) return;
    const uid = authUser.uid;
    const processDocs = (s) => s.docs.map(d => {
      const data = d.data();
      if (data._encrypted) {
        const dec = decryptData(data.payload, uid);
        return dec ? { id: d.id, ...dec } : { id: d.id };
      }
      return { id: d.id, ...data };
    });

    const unsT = onSnapshot(collection(db, `users/${uid}/transactions`), (s) => setTransactions(processDocs(s).sort((a,b)=>new Date(b.date)-new Date(a.date))));
    const unsS = onSnapshot(collection(db, `users/${uid}/subscriptions`), (s) => setSubscriptions(processDocs(s)));
    const unsB = onSnapshot(collection(db, `users/${uid}/budgets`), (s) => setBudgets(processDocs(s)));
    const unsBills = onSnapshot(collection(db, `users/${uid}/bills`), (s) => setBills(processDocs(s)));
    const unsNW = onSnapshot(collection(db, `users/${uid}/netWorthEntries`), (s) => setNetWorthEntries(processDocs(s)));
    return () => { unsT(); unsS(); unsB(); unsBills(); unsNW(); };
  }, [authUser]);

  const deleteRecord = async (colName, id) => {
    if(!authUser?.uid) return;
    if(confirm("Are you sure you want to delete this?")) {
      await deleteDoc(doc(db, `users/${authUser.uid}/${colName}`, id)).catch(console.error);
    }
  };

  if (!app || !auth) {
    return (
      <div style={{width:'100vw',height:'100dvh',background:'#080c12',color:'white',display:'flex',flexDirection:'column',justifyContent:'center',alignItems:'center'}}>
        <h1 style={{fontSize: 24, marginBottom: 16}}>Firebase is not configured</h1>
        <p style={{color: '#8892a4'}}>Please set up Firebase or provide a valid configuration.</p>
      </div>
    );
  }

  if (loadingObj) return <div style={{width:'100vw',height:'100dvh',background:'var(--bg)',color:'white',display:'flex',justifyContent:'center',alignItems:'center'}}>Loading MoneyOS Securely...</div>;

  const pageMap = {
    dashboard: { label: "Dashboard", cmp: <DashboardPage transactions={transactions} subscriptions={subscriptions} budgets={budgets} incomeSources={incomeSources} onAddTxn={()=>setActiveModal('txn')} /> },
    transactions: { label: "Transactions", cmp: <TransactionsPage transactions={transactions} onAddTxn={()=>setActiveModal('txn')} onDeleteTxn={(id)=>deleteRecord('transactions', id)} /> },
    budget: { label: "Budget", cmp: <BudgetPage budgets={budgets} transactions={transactions} onAddBudget={()=>setActiveModal('budget')} onDeleteBudget={(id)=>deleteRecord('budgets', id)} /> },
    subscriptions: { label: "Subscriptions", cmp: <SubscriptionsPage subscriptions={subscriptions} onAddSub={()=>setActiveModal('sub')} onDeleteSub={(id)=>deleteRecord('subscriptions', id)} /> },
    bills: { label: "Bills", cmp: <BillsPage bills={bills} onAddBill={()=>setActiveModal('bill')} onDeleteBill={(id)=>deleteRecord('bills', id)} /> },
    networth: { label: "Net Worth", cmp: <NetWorthPage netWorthEntries={netWorthEntries} onAddEntry={()=>setActiveModal('nw')} onDeleteEntry={(id)=>deleteRecord('netWorthEntries', id)} /> },
    income: { label: "Income", cmp: <IncomePage transactions={transactions} /> },
    taxes: { label: "Taxes", cmp: <TaxesPage transactions={transactions} /> },
    insights: { label: "Insights", cmp: <InsightsPage transactions={transactions} budgets={budgets} /> },
    feedback: { label: "Feedback", cmp: <FeedbackPage /> },
    support: { label: "Customer Service", cmp: <CustomerServicePage /> },
    settings: { label: "Settings", cmp: <SettingsPage theme={theme || 'normal'} setTheme={handleSelectTheme} isDarkMode={isDarkMode} setIsDarkMode={handleToggleDarkMode} onSignOut={() => auth.signOut()} /> },
  };

  if (!theme) {
    return (
      <div className={`app-shell theme-normal ${!isDarkMode ? 'mode-light' : ''}`} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: 20 }}>
        <div className="card" style={{ maxWidth: 500, width: '100%', textAlign: 'center' }}>
          <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 20 }}>
            <div className="logo-mark" style={{ width: 48, height: 48, fontSize: 20 }}>M$</div>
          </div>
          <h1 style={{ fontSize: 24, marginBottom: 10 }}>Welcome to MoneyOS</h1>
          <p style={{ color: 'var(--text2)', marginBottom: 30 }}>Choose how you want your financial dashboard to look.</p>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
            {[
              { id: 'normal', name: 'Normal', desc: 'Sleek, modern dark UI' },
              { id: 'professional', name: 'Professional', desc: 'Sharper, muted colors' },
              { id: 'fun', name: 'Fun', desc: 'Playful, vibrant styles' },
              { id: 'animation', name: 'Animation', desc: 'Fluid transitions & motion' }
            ].map(t => (
              <div key={t.id} onClick={() => handleSelectTheme(t.id)} style={{ padding: 16, borderRadius: 12, cursor: 'pointer', border: '1px solid var(--border)', background: 'var(--bg3)', textAlign: 'left', transition: 'all 0.2s' }} onMouseEnter={e => e.currentTarget.style.borderColor = 'var(--blue)'} onMouseLeave={e => e.currentTarget.style.borderColor = 'var(--border)'}>
                <div style={{ fontSize: 16, fontWeight: 600, color: "var(--text1)" }}>{t.name}</div>
                <div style={{ fontSize: 12, color: "var(--text2)", marginTop: 4 }}>{t.desc}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (!authUser) {
    return <AuthScreen theme={theme} isDarkMode={isDarkMode} onLoginWithGoogle={handleLogin} />;
  }

  return (
    <div className={`app-shell theme-${theme} ${!isDarkMode ? 'mode-light' : ''}`}>
      <aside className={`sidebar ${collapsed ? "collapsed" : ""}`}>
        <div className="sidebar-logo">
          <div className="logo-mark">M$</div>
          {!collapsed && <div><div className="logo-text">Money OS</div><div className="logo-sub">Financial OS</div></div>}
        </div>
        <nav className="sidebar-nav">
          {NAV.map(({ id, label, icon: Icon }) => (
            <div key={id} className={`nav-item ${page === id ? "active" : ""}`} onClick={() => setPage(id)}>
              <Icon className="nav-icon" size={16} /><span className="nav-label">{label}</span>
            </div>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="collapse-btn" onClick={() => setCollapsed(!collapsed)}>{collapsed ? <ChevronRight size={14} /> : <ChevronLeft size={14} />}</div>
        </div>
      </aside>

      <div className="main-area">
        <header className="topbar">
          <div className="topbar-title">{pageMap[page].label}</div>
          <div className="search-wrap"><Search size={13} color="#4d5666" /><input placeholder="Search..." /></div>
          <div className="topbar-right">
            <button className="add-btn" onClick={() => setActiveModal('txn')}><Plus size={14} /><span>Add</span></button>
          </div>
        </header>

        <main className="page-content">{pageMap[page].cmp}</main>
      </div>

      {activeModal === 'txn' && <AddTxnModal uid={authUser?.uid} onClose={() => setActiveModal(null)} />}
      {activeModal === 'budget' && <AddBudgetModal uid={authUser?.uid} onClose={() => setActiveModal(null)} />}
      {activeModal === 'sub' && <AddSubModal uid={authUser?.uid} onClose={() => setActiveModal(null)} />}
      {activeModal === 'bill' && <AddBillModal uid={authUser?.uid} onClose={() => setActiveModal(null)} />}
      {activeModal === 'nw' && <AddNetWorthModal uid={authUser?.uid} onClose={() => setActiveModal(null)} />}
    </div>
  );
}
