'use client';

import React, { useState, useEffect } from 'react';
import { createClient } from '@supabase/supabase-js';

// =========================================================================
// 1. DATA TYPES, SCHEMAS & INTERFACES DEFINITIONS
// =========================================================================

interface Transaction {
  id?: any;
  amount: number;
  description: string;
  category: string;
  date: string;
  type: 'income' | 'expense';
  payment_method: string; 
  notes?: string;           
  user_tag: string; 
  created_at?: string;
}

interface RecurringBill {
  id: string;
  description: string;
  amount: number;
  category: string;
  day_of_month: number;
  is_paid: boolean;
}

interface SavingsGoal {
  id: string;
  name: string;
  target: number;
  deadline: string;
}

// =========================================================================
// 2. DATABASE INITIALIZATION & CREDENTIALS MATRIX
// =========================================================================

const supabaseUrl = 'https://izebnwpqfmjykpmrnfiw.supabase.co';
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Iml6ZWJud3BxZm1qeWtwbXJuZml3Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODIyMTA1MDUsImV4cCI6MjA5Nzc4NjUwNX0.2_u18oxWRxgcVUqACScqkusV_rG7V3CTG4g7oNVL-Hk';
const supabase = createClient(supabaseUrl, supabaseAnonKey);

// =========================================================================
// 3. SYSTEM CONSTANTS, AUTOMATION DICTIONARIES & DICTIONARY MATRIX
// =========================================================================

const EXPENSE_CATEGORIES = [
  'Purchases', 'Kids', 'Car Expenses', 'Go Out', 'Health', 'Taxes', 
  'Insurance', 'Trips', 'Utilities', 'Daily_Food', 'Gaz', 'Toll & Park', 
  'Personal Expenses', 'Grosseries & S/M'
];

const INCOME_CATEGORIES = [
  'Salary & Income', 'Freelance & Side Hustle', 'Passive Income', 'Other Income'
];

const PAYMENT_METHODS = ['Cash', 'Debit Card', 'Credit Card', 'Bank Transfer', 'Mobile Pay'];
const USER_TAGS = ['👨‍💼 Me', '👩‍💼 Wife', '👶 Kids', '🏡 Household General'];

const CHART_COLORS = [
  '#2563eb', '#3b82f6', '#60a5fa', '#34d399', '#059669', '#10b981', 
  '#a7f3d0', '#f59e0b', '#fbbf24', '#f43f5e', '#ec4899', '#8b5cf6', 
  '#a78bfa', '#64748b'
];

const AUTOMATION_RULES: Record<string, string> = {
  'σκλαβενιτης': 'Grosseries & S/M',
  'lidl': 'Grosseries & S/M',
  'μασουτης': 'Grosseries & S/M',
  'αβ': 'Grosseries & S/M',
  'ab': 'Grosseries & S/M',
  'eko': 'Gaz',
  'bp': 'Gaz',
  'shell': 'Gaz',
  'βενζινη': 'Gaz',
  'δεη': 'Utilities',
  'ευδαπ': 'Utilities',
  'cosmote': 'Utilities',
  'vodafone': 'Utilities',
  'netflix': 'Go Out',
  'gregorys': 'Daily_Food',
  'everest': 'Daily_Food',
  'αττικη οδος': 'Toll & Park',
};

const PRESETS = [
  { label: '🛒 Σκλαβενίτης', amount: '50.00', category: 'Grosseries & S/M', description: 'Σκλαβενίτης', type: 'expense' },
  { label: '⛽ Βενζίνη', amount: '40.00', category: 'Gaz', description: 'ΕΚΟ Βενζίνη', type: 'expense' },
  { label: '⚡ ΔΕΗ', amount: '120.00', category: 'Utilities', description: 'ΔΕΗ Λογαριασμός', type: 'expense' },
];

const SAVINGS_GOALS_INIT: SavingsGoal[] = [
  { id: 'goal-1', name: 'Summer Vacation Vrachati 2026', target: 1500, deadline: '2026-07-23' },
];

// =========================================================================
// 4. MAIN ENTERPRISE DASHBOARD COMPONENT
// =========================================================================

export default function Dashboard() {
  // --- Core Application States ---
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [recurringBills, setRecurringBills] = useState<RecurringBill[]>([]);
  
  // --- Form State Variables ---
  const [amount, setAmount] = useState<string>('');
  const [description, setDescription] = useState<string>('');
  const [category, setCategory] = useState<string>(EXPENSE_CATEGORIES[0]);
  const [paymentMethod, setPaymentMethod] = useState<string>(PAYMENT_METHODS[1]); 
  const [userTag, setUserTag] = useState<string>(USER_TAGS[0]);
  const [notes, setNotes] = useState<string>('');
  const [txType, setTxType] = useState<'income' | 'expense'>('expense');
  const [txDate, setTxDate] = useState<string>(new Date().toISOString().split('T')[0]); 
  
  // --- Subscriptions Form Sub-States ---
  const [recDesc, setRecDesc] = useState<string>('');
  const [recAmount, setRecAmount] = useState<string>('');
  const [recDay, setRecDay] = useState<string>('1');
  const [recCat, setRecCat] = useState<string>(EXPENSE_CATEGORIES[8]);

  // --- UI Controls & Global Filters ---
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [budgetLimit, setBudgetLimit] = useState<number>(500); 
  const [selectedMonth, setSelectedMonth] = useState<string>(new Date().toISOString().substring(0, 7)); 
  const [loading, setLoading] = useState<boolean>(false);
  const [darkMode, setDarkMode] = useState<boolean>(false); 

  // =========================================================================
  // 5. REAL-TIME DATA PIPELINE SYNCHRONIZATION
  // =========================================================================
  
  useEffect(() => {
    fetchTransactions();
    fetchRecurringBills();

    // Live Postgres Changes Subscriptions
    const txChannel = supabase
      .channel('tx-realtime-channel')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'transactions' }, () => { fetchTransactions(); })
      .subscribe();

    const billChannel = supabase
      .channel('bill-realtime-channel')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'recurring_bills' }, () => { fetchRecurringBills(); })
      .subscribe();

    return () => { 
      supabase.removeChannel(txChannel); 
      supabase.removeChannel(billChannel);
    };
  }, [selectedMonth]);

  // =========================================================================
  // 6. BUSINESS LOGIC HANDLERS & DATABASE MUTATIONS
  // =========================================================================

  const fetchTransactions = async () => {
    const { data, error } = await supabase.from('transactions').select('*').order('date', { ascending: false });
    if (!error && data) {
      setTransactions(data as Transaction[]);
    }
  };

  const fetchRecurringBills = async () => {
    const { data, error } = await supabase.from('recurring_bills').select('*').order('day_of_month', { ascending: true });
    if (!error && data) {
      setRecurringBills(data as RecurringBill[]);
    } else {
      // Local Memory Seed Fallback Mode
      setRecurringBills([
        { id: 'rec-1', description: 'Netflix Premium Pack', amount: 15.99, category: 'Go Out', day_of_month: 5, is_paid: false },
        { id: 'rec-2', description: 'Fiber Home Internet', amount: 35.00, category: 'Utilities', day_of_month: 12, is_paid: false }
      ]);
    }
  };

  const handleDescriptionChange = (text: string) => {
    setDescription(text);
    const normalized = text.toLowerCase().trim();
    for (const [key, value] of Object.entries(AUTOMATION_RULES)) {
      if (normalized.includes(key)) {
        setCategory(value);
        break;
      }
    }
  };

  const handleTypeToggle = (type: 'income' | 'expense') => {
    setTxType(type);
    setCategory(type === 'income' ? INCOME_CATEGORIES[0] : EXPENSE_CATEGORIES[0]);
  };

  const handleAddTransaction = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!amount) return;
    setLoading(true);

    const payload: Transaction = {
      amount: parseFloat(amount),
      description: description.trim() || 'Untitled Entry Log',
      category: category,
      type: txType,
      date: txDate,
      payment_method: paymentMethod || 'Debit Card',
      user_tag: userTag || '👨‍💼 Me',
      notes: notes.trim() || ''
    };

    const { error } = await supabase.from('transactions').insert([payload]);
    setLoading(false);

    if (!error) {
      setAmount('');
      setDescription('');
      setNotes('');
      fetchTransactions();
    } else {
      // Comprehensive Analytical Interceptor Dialog
      alert(`SUPABASE WRITE FAIL:\n\nMessage: ${error.message}\nCode: ${error.code}\nDetails: ${error.details}\nHint: Check if these columns exist or are set to NOT NULL in your Table structure.`);
    }
  };

  const handleDeleteTransaction = async (id: any) => {
    if (!window.confirm('Permanently delete this row record from Supabase Storage?')) return;
    const { error } = await supabase.from('transactions').delete().eq('id', id);
    if (!error) fetchTransactions();
  };

  // --- Subscriptions Cloud Functions ---
  const handleAddRecurringBill = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!recDesc || !recAmount) return;

    const newBill = {
      description: recDesc,
      amount: parseFloat(recAmount),
      category: recCat,
      day_of_month: parseInt(recDay) || 1,
      is_paid: false
    };

    const { error } = await supabase.from('recurring_bills').insert([newBill]);
    if (!error) {
      setRecDesc('');
      setRecAmount('');
      fetchRecurringBills();
    } else {
      setRecurringBills([...recurringBills, { ...newBill, id: `fallback-${Date.now()}` }]);
    }
  };

  const toggleBillPaid = async (bill: RecurringBill) => {
    const { error } = await supabase.from('recurring_bills').update({ is_paid: !bill.is_paid }).eq('id', bill.id);
    if (!error) {
      fetchRecurringBills();
    } else {
      setRecurringBills(recurringBills.map(b => b.id === bill.id ? { ...b, is_paid: !b.is_paid } : b));
    }
  };

  const deleteRecurringBill = async (id: string) => {
    const { error } = await supabase.from('recurring_bills').delete().eq('id', id);
    if (!error) {
      fetchRecurringBills();
    } else {
      setRecurringBills(recurringBills.filter(b => b.id !== id));
    }
  };

  // =========================================================================
  // 7. CSV AUTOMATED STATEMENT IMPORT ENGINE
  // =========================================================================
  
  const handleCSVImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (evt) => {
      const text = evt.target?.result as string;
      if (!text) return;

      const lines = text.split('\n');
      const batchTransactions: Transaction[] = [];

      for (let i = 1; i < lines.length; i++) {
        const line = lines[i].trim();
        if (!line) continue;

        const columns = line.includes(';') ? line.split(';') : line.split(',');
        if (columns.length < 3) continue;

        let rawDate = columns[0]?.replace(/"/g, '').trim();
        let rawDesc = columns[1]?.replace(/"/g, '').trim() || 'Bank CSV Transaction';
        let rawAmount = columns[2]?.replace(/"/g, '').trim();

        if (rawDate.includes('/')) {
          const parts = rawDate.split('/');
          if (parts[2]?.length === 4) rawDate = `${parts[2]}-${parts[1]}-${parts[0]}`;
        }

        const parsedAmount = parseFloat(rawAmount.replace(/[+-]/, ''));
        if (isNaN(parsedAmount)) continue;

        const transactionalType = rawAmount.includes('-') || parsedAmount < 0 || rawDesc.toLowerCase().includes('payment') ? 'expense' : 'income';

        let assignedCategory = transactionalType === 'income' ? INCOME_CATEGORIES[0] : EXPENSE_CATEGORIES[0];
        for (const [key, catValue] of Object.entries(AUTOMATION_RULES)) {
          if (rawDesc.toLowerCase().includes(key)) {
            assignedCategory = catValue;
            break;
          }
        }

        batchTransactions.push({
          amount: Math.abs(parsedAmount),
          description: rawDesc,
          category: assignedCategory,
          type: transactionalType,
          date: rawDate.length === 10 ? rawDate : new Date().toISOString().split('T')[0],
          payment_method: 'Bank Transfer',
          user_tag: '🏡 Household General',
          notes: 'Imported via Bank Statement CSV Compiler Module'
        });
      }

      if (batchTransactions.length > 0) {
        setLoading(true);
        const { error } = await supabase.from('transactions').insert(batchTransactions);
        setLoading(false);
        if (!error) {
          alert(`SUCCESS!\nSuccessfully compiled and written ${batchTransactions.length} operations to Cloud Bucket Storage!`);
          fetchTransactions();
        } else {
          alert(`BULK DATA WRITE FAILURE:\n\n${error.message}`);
        }
      }
    };
    reader.readAsText(file);
  };

  // --- Modifiers & Export Logic Vectors ---
  const applyPreset = (preset: typeof PRESETS[0]) => {
    setAmount(preset.amount); 
    setTxType(preset.type as 'income' | 'expense');
    setCategory(preset.category); 
    setDescription(preset.description);
  };

  const applySplitModifier = (divisor: number) => {
    const currentVal = parseFloat(amount);
    if (!isNaN(currentVal) && currentVal > 0) {
      setAmount((currentVal / divisor).toFixed(2));
      setDescription((prev) => prev.includes('(Split)') ? prev : `${prev} (Split 1/${divisor})`);
    }
  };

  const exportToCSV = () => {
    if (filteredTransactions.length === 0) return;
    const headers = ['ID', 'Date', 'Type', 'Category', 'Description', 'User Tag', 'Method', 'Amount (€)'];
    const rows = filteredTransactions.map(t => [t.id || 'N/A', t.date, t.type.toUpperCase(), t.category, t.description, t.user_tag, t.payment_method, t.amount]);
    const csvContent = "data:text/csv;charset=utf-8," + [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
    const link = document.createElement("a"); link.setAttribute("href", encodeURI(csvContent));
    link.setAttribute("download", `Analytical_Ledger_Report_${selectedMonth}.csv`); 
    link.click();
  };

  // =========================================================================
  // 8. DATA METRICS CALCULATORS & PIPELINE SUMMARY VECTORS
  // =========================================================================
  
  const lifetimeInflow = transactions.filter(t => t.type === 'income').reduce((sum, t) => sum + Number(t.amount), 0);
  const lifetimeOutflow = transactions.filter(t => t.type !== 'income').reduce((sum, t) => sum + Number(t.amount), 0);
  const totalSavingsUpToNow = lifetimeInflow - lifetimeOutflow;

  const monthlyTransactions = transactions.filter(t => t.date && t.date.startsWith(selectedMonth));
  const totalInflow = monthlyTransactions.filter(t => t.type === 'income').reduce((sum, t) => sum + Number(t.amount), 0);
  
  const unpaidSubscriptionsTotal = recurringBills.filter(b => !b.is_paid).reduce((sum, b) => sum + b.amount, 0);
  const totalOutflow = monthlyTransactions.filter(t => t.type !== 'income').reduce((sum, t) => sum + Number(t.amount), 0) + unpaidSubscriptionsTotal;
  const netSavings = totalInflow - totalOutflow;

  const budgetPercentage = budgetLimit > 0 ? Math.min((totalOutflow / budgetLimit) * 100, 100) : 0;
  
  const filteredTransactions = monthlyTransactions.filter(t => 
    t.description?.toLowerCase().includes(searchQuery.toLowerCase()) || 
    t.category?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    t.user_tag?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const pieData = EXPENSE_CATEGORIES.map(cat => {
    const baseValue = monthlyTransactions.filter(t => t.type !== 'income' && t.category === cat).reduce((sum, t) => sum + Number(t.amount), 0);
    const subValue = recurringBills.filter(b => b.category === cat).reduce((sum, b) => sum + b.amount, 0);
    return { name: cat, value: baseValue + subValue };
  }).filter(item => item.value > 0);

  const totalPieSum = pieData.reduce((sum, item) => sum + item.value, 0);

  const monthlyBreakdown = transactions.reduce((acc, t) => {
    const month = t.date?.substring(0, 7) || 'Unknown';
    if (!acc[month]) acc[month] = { name: month, Income: 0, Expense: 0 };
    if (t.type === 'income') acc[month].Income += Number(t.amount);
    else acc[month].Expense += Number(t.amount);
    return acc;
  }, {} as Record<string, { name: string; Income: number; Expense: number }>);

  const trendData = Object.values(monthlyBreakdown).sort((a, b) => a.name.localeCompare(b.name));

  // =========================================================================
  // 9. RENDER PRESENTATION LAYER ARCHITECTURE (HTML/JSX)
  // =========================================================================

  return (
    <div className={`min-h-screen font-sans p-6 transition-colors duration-300 ${darkMode ? 'bg-slate-950 text-slate-100' : 'bg-gray-50 text-gray-800'}`}>
      <div className="max-w-4xl mx-auto">
        
        {budgetPercentage >= 100 && (
          <div className="mb-6 p-4 bg-red-100 border-l-4 border-red-500 text-red-800 rounded-r-xl font-bold text-xs uppercase tracking-wide animate-pulse">
            ⚠️ Attention: Monthly General Budget Limit Blown Out! Reduce Outflows.
          </div>
        )}

        <header className="mb-8 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-gray-200 dark:border-slate-800 pb-5">
          <div>
            <h1 className="text-3xl font-black tracking-tight">Household Dashboard</h1>
            <p className="text-xs font-bold text-gray-400 dark:text-slate-500 uppercase tracking-widest mt-1">Enterprise Analytical Architecture Ledger System</p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <button type="button" onClick={() => setDarkMode(!darkMode)} className={`px-4 py-2 rounded-xl border text-xs font-black uppercase tracking-wider transition ${darkMode ? 'bg-slate-900 border-slate-800 text-amber-400' : 'bg-white border-gray-200 text-slate-700'}`}>
              {darkMode ? '☀️ LIGHT' : '🌙 MIDNIGHT'}
            </button>
            <button type="button" onClick={exportToCSV} className="px-4 py-2 bg-emerald-600 text-white font-black text-xs rounded-xl shadow-sm uppercase transition">
              📊 Export CSV
            </button>
            <div className={`flex items-center gap-2 px-3 py-1.5 rounded-xl border ${darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-gray-200'}`}>
              <input type="month" value={selectedMonth} onChange={(e) => setSelectedMonth(e.target.value)} className="bg-transparent font-black text-xs focus:outline-none cursor-pointer" />
            </div>
          </div>
        </header>

        {/* Operational KPI Counters Suite Component */}
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 mb-8">
          <div className={`p-4 rounded-xl border ${darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-gray-100'}`}>
            <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Inflows (Month)</p>
            <p className="text-xl font-black text-emerald-600 mt-1">€{totalInflow.toFixed(2)}</p>
          </div>
          <div className={`p-4 rounded-xl border ${darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-gray-100'}`}>
            <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Outflows (+Subs)</p>
            <p className="text-xl font-black text-red-600 mt-1">€{totalOutflow.toFixed(2)}</p>
          </div>
          <div className={`p-4 rounded-xl border ${darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-gray-100'}`}>
            <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Net Savings (Month)</p>
            <p className={`text-xl font-black mt-1 ${netSavings >= 0 ? 'text-emerald-500' : 'text-red-600'}`}>€{netSavings.toFixed(2)}</p>
          </div>
          <div className={`p-4 rounded-xl border ${darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-gray-100'}`}>
            <p className="text-[10px] font-black text-blue-500 uppercase tracking-widest">Total Savings Balance</p>
            <p className="text-xl font-black text-blue-500 mt-1">€{totalSavingsUpToNow.toFixed(2)}</p>
          </div>
        </div>
        
        {/* CSV Bank Statement Fast-Import System Controller */}
        <div className={`p-4 rounded-xl border mb-8 ${darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-gray-100'}`}>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h3 className="text-xs font-black uppercase tracking-wider text-emerald-500">📁 Bank E-Banking CSV Statement Smart Importer</h3>
              <p className="text-[11px] text-gray-400 mt-0.5">Upload exported bank logs to automatically parse, cross-categorize and batch write operations to Cloud Storage.</p>
            </div>
            <label className="px-4 py-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-950 dark:hover:bg-slate-900 border dark:border-slate-800 text-xs font-black rounded-xl uppercase cursor-pointer tracking-wider text-center transition">
              📂 Select Statement CSV
              <input type="file" accept=".csv" onChange={handleCSVImport} className="hidden" />
            </label>
          </div>
        </div>

        {/* Envelope Budget Tracker Target Meter */}
        <div className={`p-4 rounded-xl border mb-8 grid grid-cols-1 sm:grid-cols-4 gap-4 items-center ${darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-gray-100'}`}>
          <div>
            <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1">Set Month Limit</label>
            <input type="number" value={budgetLimit} onChange={(e) => setBudgetLimit(Math.max(0, parseFloat(e.target.value) || 0))} className="font-black p-1.5 border rounded bg-transparent text-xs focus:outline-none w-full" />
          </div>
          <div className="sm:col-span-3">
            <div className="flex justify-between text-[11px] font-black text-gray-400 mb-1">
              <span>Dynamic Envelope Matrix Status</span>
              <span>{budgetPercentage.toFixed(1)}% Used</span>
            </div>
            <div className="w-full bg-gray-200 dark:bg-slate-950 h-2 rounded-full overflow-hidden">
              <div className={`h-full transition-all ${budgetPercentage >= 100 ? 'bg-red-500' : budgetPercentage >= 85 ? 'bg-amber-500' : 'bg-blue-600'}`} style={{ width: `${budgetPercentage}%` }} />
            </div>
          </div>
        </div>

        {/* Savings Goal Tracker Milestone Asset */}
        <div className={`p-4 rounded-xl border mb-8 ${darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-gray-100'}`}>
          {SAVINGS_GOALS_INIT.map((goal) => {
            const goalPercent = Math.min((Math.max(0, netSavings) / goal.target) * 100, 100);
            return (
              <div key={goal.id} className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex-1">
                  <div className="flex justify-between text-xs font-black text-gray-400 mb-1">
                    <span>🎯 Milestone Target: {goal.name} (Deadline Matrix Frame)</span>
                    <span>€{Math.max(0, netSavings).toFixed(0)} / €{goal.target}</span>
                  </div>
                  <div className="w-full bg-gray-200 dark:bg-slate-950 h-2 rounded-full overflow-hidden">
                    <div className="bg-emerald-500 h-full rounded-full transition-all" style={{ width: `${goalPercent}%` }} />
                  </div>
                </div>
                <div className="w-10 h-10 rounded-full border-2 border-emerald-500/20 text-[11px] font-black text-emerald-500 flex items-center justify-center">{goalPercent.toFixed(0)}%</div>
              </div>
            );
          })}
        </div>

        {/* Visual Zero-Dependency Analytics Graphics Layer */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
          <div className={`p-6 rounded-xl shadow-sm border flex flex-col justify-between ${darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-gray-100'}`}>
            <h2 className="text-xs font-black uppercase tracking-widest mb-4 text-red-500">📉 Spend Distribution Matrix (Pie Analytics)</h2>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-6 h-64">
              {pieData.length === 0 ? (
                <div className="text-xs text-gray-400 italic">No operational outflows inside this month allocation vector.</div>
              ) : (
                <>
                  <div className="relative w-36 h-36">
                    <svg viewBox="0 0 42 42" className="w-full h-full transform -rotate-90">
                      <circle cx="21" cy="21" r="15.915" fill="transparent" stroke={darkMode ? '#1e293b' : '#f1f5f9'} strokeWidth="4" />
                      {(() => {
                        let accumulatedPercent = 0;
                        return pieData.map((item, idx) => {
                          const percentage = (item.value / totalPieSum) * 100;
                          const strokeDasharray = `${percentage} ${100 - percentage}`;
                          const strokeDashoffset = 100 - accumulatedPercent;
                          accumulatedPercent += percentage;
                          return (
                            <circle key={idx} cx="21" cy="21" r="15.915" fill="transparent" stroke={CHART_COLORS[idx % CHART_COLORS.length]} strokeWidth="4.2" strokeDasharray={strokeDasharray} strokeDashoffset={strokeDashoffset} />
                          );
                        });
                      })()}
                    </svg>
                    <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                      <span className="text-[10px] font-bold text-gray-400 uppercase">Total</span>
                      <span className="text-sm font-black">€{totalPieSum.toFixed(0)}</span>
                    </div>
                  </div>
                  <div className="space-y-1 max-h-48 overflow-y-auto flex-1 w-full">
                    {pieData.map((item, idx) => (
                      <div key={idx} className="flex items-center justify-between text-[11px] font-bold">
                        <div className="flex items-center gap-1.5 truncate max-w-[70%]">
                          <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: CHART_COLORS[idx % CHART_COLORS.length] }} />
                          <span className="truncate text-gray-500 dark:text-slate-400">{item.name}</span>
                        </div>
                        <span className="font-mono">€{item.value.toFixed(0)}</span>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </div>
          </div>

          <div className={`p-6 rounded-xl shadow-sm border flex flex-col justify-between ${darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-gray-100'}`}>
            <h2 className="text-xs font-black uppercase tracking-widest mb-4 text-blue-500">📅 Historical Cash Flow Performance Vectors</h2>
            <div className="h-64 flex flex-col justify-between">
              {trendData.length === 0 ? (
                <div className="flex items-center justify-center h-full text-xs text-gray-400 italic">No ledger vectors compiled in storage yet.</div>
              ) : (
                <div className="flex items-end justify-between gap-2 pt-6 h-48 border-b border-gray-200 dark:border-slate-800 px-2">
                  {trendData.slice(-5).map((month, idx) => {
                    const maxVal = Math.max(...trendData.map(m => Math.max(m.Income, m.Expense)), 1);
                    const incHeight = (month.Income / maxVal) * 100;
                    const expHeight = (month.Expense / maxVal) * 100;
                    return (
                      <div key={idx} className="flex flex-col items-center flex-1">
                        <div className="w-full flex items-end justify-center gap-1.5 h-36">
                          <div style={{ height: `${incHeight}%` }} className="w-3 bg-emerald-500 rounded-t shadow-sm" />
                          <div style={{ height: `${expHeight}%` }} className="w-3 bg-red-500 rounded-t shadow-sm" />
                        </div>
                        <span className="text-[9px] font-black font-mono mt-2 text-gray-400 uppercase">{month.name}</span>
                      </div>
                    );
                  })}
                </div>
              )}
              <div className="flex justify-center gap-4 text-[10px] font-black uppercase mt-2">
                <div className="flex items-center gap-1"><span className="w-2.5 h-2.5 bg-emerald-500 rounded" /> Inflows</div>
                <div className="flex items-center gap-1"><span className="w-2.5 h-2.5 bg-red-500 rounded" /> Outflows</div>
              </div>
            </div>
          </div>
        </div>

        {/* Dynamic Cloud Subscriptions Controller System Block */}
        <div className={`p-6 rounded-xl border mb-8 ${darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-gray-100'}`}>
          <h2 className="text-xs font-black uppercase tracking-widest text-amber-500 mb-4">🔁 Cloud-Synchronized Subscriptions Panel</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
            <form onSubmit={handleAddRecurringBill} className="md:col-span-1 space-y-2 border-r dark:border-slate-800 pr-4">
              <input type="text" placeholder="Bill Pack, e.g. Netflix" required value={recDesc} onChange={(e) => setRecDesc(e.target.value)} className="w-full p-2 border text-xs rounded-lg bg-transparent outline-none font-bold" />
              <input type="number" step="0.01" required placeholder="Amount €" value={recAmount} onChange={(e) => setRecAmount(e.target.value)} className="w-full p-2 border text-xs rounded-lg bg-transparent outline-none font-black" />
              <div className="grid grid-cols-2 gap-1">
                <input type="number" placeholder="Day (1-31)" min="1" max="31" required value={recDay} onChange={(e) => setRecDay(e.target.value)} className="p-2 border text-xs rounded-lg bg-transparent outline-none font-bold" />
                <select value={recCat} onChange={(e) => setRecCat(e.target.value)} className="p-2 border text-[10px] rounded-lg bg-transparent outline-none font-bold">
                  {EXPENSE_CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <button type="submit" className="w-full text-xs p-2 bg-amber-500 hover:bg-amber-600 text-slate-950 font-black uppercase rounded-lg transition">Save Sub to Cloud</button>
            </form>
            <div className="md:col-span-2 space-y-2 max-h-48 overflow-y-auto pl-2">
              {recurringBills.map(bill => (
                <div key={bill.id} className={`p-2 border rounded-xl flex items-center justify-between transition ${bill.is_paid ? 'opacity-40 border-slate-200 bg-gray-100/50' : 'border-amber-500/20 bg-amber-500/5'}`}>
                  <div>
                    <p className="text-xs font-black">{bill.description}</p>
                    <p className="text-[9px] font-bold text-gray-400">Due Day: {bill.day_of_month} | Category: {bill.category}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <p className="text-xs font-black text-red-500">€{bill.amount.toFixed(2)}</p>
                    <button type="button" onClick={() => toggleBillPaid(bill)} className={`px-2 py-1 rounded text-[9px] font-black uppercase ${bill.is_paid ? 'bg-gray-500 text-white' : 'bg-emerald-600 text-white'}`}>{bill.is_paid ? 'Paid ✓' : 'Mark Paid'}</button>
                    <button type="button" onClick={() => deleteRecurringBill(bill.id)} className="text-gray-400 hover:text-red-500 text-xs">🗑️</button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Input Forms & Output Audit Streams Core Row Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          
          {/* Manual Entry Block Form Component */}
          <div className={`p-4 rounded-xl border h-fit ${darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-gray-100'}`}>
            <h2 className="text-xs font-black mb-3 uppercase tracking-wider">Manual Core Input</h2>
            <div className="grid grid-cols-2 gap-2 mb-3 bg-gray-100 dark:bg-slate-950 p-1 rounded-lg">
              <button type="button" onClick={() => handleTypeToggle('expense')} className={`py-1 text-xs font-black rounded ${txType === 'expense' ? 'bg-white dark:bg-slate-900 text-red-600 shadow-sm' : 'text-gray-500'}`}>Expense</button>
              <button type="button" onClick={() => handleTypeToggle('income')} className={`py-1 text-xs font-black rounded ${txType === 'income' ? 'bg-white dark:bg-slate-900 text-emerald-600 shadow-sm' : 'text-gray-500'}`}>Income</button>
            </div>
            
            <form onSubmit={handleAddTransaction} className="space-y-3">
              <div>
                <label className="block text-[10px] font-black text-gray-400 uppercase mb-0.5">Amount (€) *</label>
                <div className="relative">
                  <input type="number" step="0.01" required value={amount} onChange={(e) => setAmount(e.target.value)} className="w-full p-2 border text-xs rounded-lg outline-none bg-transparent font-black" />
                  <div className="absolute right-1 top-1.5 flex gap-1">
                    <button type="button" onClick={() => applySplitModifier(2)} className="text-[10px] bg-gray-500/10 text-gray-400 px-1.5 rounded">½</button>
                    <button type="button" onClick={() => applySplitModifier(3)} className="text-[10px] bg-gray-500/10 text-gray-400 px-1.5 rounded">⅓</button>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[10px] font-black text-gray-400 uppercase mb-0.5">Date Picker</label>
                  <input type="date" value={txDate} onChange={(e) => setTxDate(e.target.value)} className="w-full p-1.5 border text-xs rounded-lg bg-transparent font-bold" />
                </div>
                <div>
                  <label className="block text-[10px] font-black text-gray-400 uppercase mb-0.5">Payment Method</label>
                  <select value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value)} className="w-full p-1.5 border text-xs rounded-lg bg-transparent font-bold">
                    {PAYMENT_METHODS.map(m => <option key={m} value={m}>{m}</option>)}
                  </select>
                </div>
              </div>
              
              <div>
                <label className="block text-[10px] font-black text-gray-400 uppercase mb-0.5">Family User Tag Tracker</label>
                <select value={userTag} onChange={(e) => setUserTag(e.target.value)} className="w-full p-2 border text-xs rounded-lg bg-transparent font-bold">
                  {USER_TAGS.map(t => <option key={t} value={t}>{t}</option>)}
                </select>
              </div>

              <div>
                <label className="block text-[10px] font-black text-gray-400 uppercase mb-0.5">Structural Category</label>
                <select value={category} onChange={(e) => setCategory(e.target.value)} className="w-full p-2 border text-xs rounded-lg bg-transparent font-bold">
                  {txType === 'income' ? INCOME_CATEGORIES.map(c => <option key={c} value={c}>{c}</option>) : EXPENSE_CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              
              <div>
                <label className="block text-[10px] font-black text-gray-400 uppercase mb-0.5">Merchant Name (Auto-detects Category)</label>
                <input type="text" placeholder="Merchant name..." value={description} onChange={(e) => handleDescriptionChange(e.target.value)} className="w-full p-2 text-xs border rounded-lg bg-transparent font-bold" />
              </div>

              <div>
                <label className="block text-[10px] font-black text-gray-400 uppercase mb-0.5">Notes Remark (Optional)</label>
                <input type="text" placeholder="Operational comments..." value={notes} onChange={(e) => setNotes(e.target.value)} className="w-full p-2 text-xs border rounded-lg bg-transparent font-bold" />
              </div>

              <button type="submit" disabled={loading} className={`w-full text-white p-2.5 rounded-lg font-black text-xs uppercase tracking-wider transition ${txType === 'income' ? 'bg-emerald-600' : 'bg-slate-900 dark:bg-slate-800'}`}>
                {loading ? 'Syncing...' : 'Add Storage Row'}
              </button>
            </form>

            <div className="mt-4 pt-3 border-t border-gray-100 dark:border-slate-800">
              <div className="flex flex-wrap gap-1">
                {PRESETS.map((p, idx) => (
                  <button key={idx} type="button" onClick={() => applyPreset(p)} className="text-[9px] px-2 py-1 rounded border dark:border-slate-800 text-gray-500 font-bold">
                    {p.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Ledger Operations Activity Audit Stream Component */}
          <div className={`p-4 rounded-xl border md:col-span-2 ${darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-gray-100'}`}>
            <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-2 mb-3 pb-2 border-b dark:border-slate-800">
              <h2 className="text-xs font-black uppercase">Operational Activity Stream logs ({selectedMonth})</h2>
              <input type="text" placeholder="Filter descriptions or user tags..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className="text-xs p-1.5 border rounded-lg bg-transparent w-48 font-bold" />
            </div>
            
            <div className="divide-y divide-gray-100 dark:divide-slate-800 max-h-[520px] overflow-y-auto pr-1">
              {filteredTransactions.length === 0 ? (
                <div className="p-8 text-center text-xs text-gray-400 italic">No operational transactions indexed for this timeframe vector.</div>
              ) : (
                filteredTransactions.map((t: Transaction) => (
                  <div key={t.id} className="py-2.5 flex justify-between items-center group text-xs font-bold animate-fadeIn">
                    <div>
                      <div className="flex items-center gap-2">
                        <p className="font-black">{t.description}</p>
                        <span className="px-1.5 py-0.5 bg-slate-100 dark:bg-slate-800 rounded text-[9px] font-black text-blue-500 uppercase tracking-tight">
                          {t.user_tag || '🏡 Household General'}
                        </span>
                      </div>
                      <span className="text-[9px] text-gray-400 font-mono font-bold">{t.date} | {t.category} | {t.payment_method}</span>
                      {t.notes && <p className="text-[10px] text-gray-400 italic font-medium mt-0.5">Remark: {t.notes}</p>}
                    </div>
                    <div className="flex items-center gap-2">
                      <p className={`font-black ${t.type === 'income' ? 'text-emerald-600' : 'text-red-600'}`}>
                        {t.type === 'income' ? '+' : '-'}€{Number(t.amount).toFixed(2)}
                      </p>
                      <button type="button" onClick={() => handleDeleteTransaction(t.id)} className="text-gray-400 hover:text-red-500 transition p-1">
                        🗑️
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

        </div>

      </div>
    </div>
  );
}