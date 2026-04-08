import React, { useState, useEffect } from 'react';
import { supabase } from './lib/supabase';
import { Auth } from './components/Auth';
import { SubmissionForm } from './components/SubmissionForm';
import { AdminDashboard } from './components/AdminDashboard';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Shield, LayoutDashboard, Send, LogOut } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

export default function App() {
  const [user, setUser] = useState<any>(null);
  const [role, setRole] = useState<'admin' | 'member' | null>(null);
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState<'form' | 'admin'>('form');

  useEffect(() => {
    // Get initial session
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null);
      if (session?.user) {
        fetchRole(session.user.id);
      } else {
        setLoading(false);
      }
    });

    // Listen for auth changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
      if (session?.user) {
        fetchRole(session.user.id);
      } else {
        setRole(null);
        setLoading(false);
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  const fetchRole = async (userId: string) => {
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('role')
        .eq('id', userId)
        .single();
      
      if (data) {
        setRole(data.role);
        if (data.role === 'admin') setView('admin');
      }
    } catch (err) {
      console.error('Error fetching role:', err);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="w-12 h-12 border-4 border-indigo-600/30 border-t-indigo-600 rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <ErrorBoundary>
      <div className="min-h-screen bg-[#F8F9FD] text-gray-900 font-sans selection:bg-indigo-100 selection:text-indigo-700">
        {/* Navigation */}
        <header className="sticky top-0 z-40 bg-white/80 backdrop-blur-xl border-b border-gray-100">
          <div className="max-w-7xl mx-auto px-6 h-20 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center shadow-lg shadow-indigo-200">
                <Shield className="text-white" size={20} />
              </div>
              <span className="text-xl font-black tracking-tight text-gray-900">WorkReport</span>
            </div>

            {user && (
              <div className="flex items-center gap-4">
                {role === 'admin' && (
                  <div className="hidden md:flex bg-gray-100 p-1 rounded-xl">
                    <button
                      onClick={() => setView('form')}
                      className={`px-4 py-2 rounded-lg text-sm font-bold transition-all flex items-center gap-2 ${
                        view === 'form' ? 'bg-white text-indigo-600 shadow-sm' : 'text-gray-500 hover:text-gray-700'
                      }`}
                    >
                      <Send size={16} />
                      <span>Report</span>
                    </button>
                    <button
                      onClick={() => setView('admin')}
                      className={`px-4 py-2 rounded-lg text-sm font-bold transition-all flex items-center gap-2 ${
                        view === 'admin' ? 'bg-white text-indigo-600 shadow-sm' : 'text-gray-500 hover:text-gray-700'
                      }`}
                    >
                      <LayoutDashboard size={16} />
                      <span>Dashboard</span>
                    </button>
                  </div>
                )}
                <Auth />
              </div>
            )}
          </div>
        </header>

        <main className="pb-20">
          {!user ? (
            <Auth />
          ) : (
            <AnimatePresence mode="wait">
              {view === 'form' ? (
                <motion.div
                  key="form"
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 20 }}
                  transition={{ duration: 0.3 }}
                >
                  <SubmissionForm onComplete={() => role === 'admin' && setView('admin')} />
                </motion.div>
              ) : (
                <motion.div
                  key="admin"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  transition={{ duration: 0.3 }}
                >
                  <AdminDashboard />
                </motion.div>
              )}
            </AnimatePresence>
          )}
        </main>
        
        <footer className="py-10 border-t border-gray-100 bg-white">
          <div className="max-w-7xl mx-auto px-6 flex flex-col items-center justify-center gap-4">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 bg-indigo-600 rounded-lg flex items-center justify-center shadow-md shadow-indigo-100">
                <Shield className="text-white" size={16} />
              </div>
              <span className="text-lg font-black tracking-tight text-gray-900">WorkReport</span>
            </div>
            <p className="text-sm text-gray-400 font-medium">© 2026 All Rights Reserved</p>
            <div className="flex items-center gap-2 text-xs font-black uppercase tracking-[0.3em] text-indigo-600/40">
              Developed BY Sagor
            </div>
          </div>
        </footer>

        {/* Mobile Navigation */}
        {user && role === 'admin' && (
          <div className="md:hidden fixed bottom-6 left-1/2 -translate-x-1/2 bg-white/90 backdrop-blur-xl border border-gray-100 shadow-2xl rounded-2xl p-2 flex items-center gap-2 z-50">
            <button
              onClick={() => setView('form')}
              className={`p-3 rounded-xl transition-all ${
                view === 'form' ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-200' : 'text-gray-400'
              }`}
            >
              <Send size={24} />
            </button>
            <button
              onClick={() => setView('admin')}
              className={`p-3 rounded-xl transition-all ${
                view === 'admin' ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-200' : 'text-gray-400'
              }`}
            >
              <LayoutDashboard size={24} />
            </button>
          </div>
        )}
      </div>
    </ErrorBoundary>
  );
}
