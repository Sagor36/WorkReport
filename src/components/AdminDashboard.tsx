import React, { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { Instagram, Mail, Calendar, User as UserIcon, Image as ImageIcon, X, Download, ChevronRight, Search, Trash2, Loader2 } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface Submission {
  id: string;
  user_id: string;
  user_name: string;
  created_at: string;
  insta_count: number;
  insta_screenshots: string[];
  email_count: number;
  email_screenshots: string[];
}

export const AdminDashboard = () => {
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedSubmission, setSelectedSubmission] = useState<Submission | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [deletingId, setDeletingId] = useState<string | null>(null);

  useEffect(() => {
    fetchSubmissions();

    // Set up real-time subscription
    const channel = supabase
      .channel('submissions_changes')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'submissions' }, () => {
        fetchSubmissions();
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const fetchSubmissions = async () => {
    const { data, error } = await supabase
      .from('submissions')
      .select('*')
      .order('created_at', { ascending: false });
    
    if (data) {
      setSubmissions(data);
    }
    setLoading(false);
  };

  const deleteSubmission = async (submission: Submission) => {
    console.log('Starting deletion for submission:', submission.id);
    setDeletingId(submission.id);
    try {
      // 1. Delete files from Storage
      const allFiles = [...submission.insta_screenshots, ...submission.email_screenshots];
      
      if (allFiles.length > 0) {
        const filePaths = allFiles.map(url => {
          const parts = url.split('/submissions/');
          return parts.length > 1 ? parts[1] : null;
        }).filter(Boolean) as string[];

        if (filePaths.length > 0) {
          await supabase.storage
            .from('submissions')
            .remove(filePaths);
        }
      }

      // 2. Delete record from Database
      const { error: dbError } = await supabase
        .from('submissions')
        .delete()
        .eq('id', submission.id);

      if (dbError) throw dbError;

      // Update local state
      setSubmissions(prev => prev.filter(s => s.id !== submission.id));
      if (selectedSubmission?.id === submission.id) {
        setSelectedSubmission(null);
      }
    } catch (error: any) {
      console.error('Delete error details:', error);
      // We'll show the error in the console, but since alert is blocked, 
      // the user will see the button stop loading
    } finally {
      setDeletingId(null);
    }
  };

  const filteredSubmissions = submissions.filter(s => 
    s.user_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    s.user_id?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const formatDate = (dateString: string) => {
    if (!dateString) return 'N/A';
    return new Intl.DateTimeFormat('en-GB', {
      weekday: 'short',
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: true
    }).format(new Date(dateString));
  };

  return (
    <div className="max-w-7xl mx-auto py-10 px-4">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-10">
        <div>
          <h2 className="text-3xl font-bold text-gray-900 mb-2">Admin Dashboard</h2>
          <p className="text-gray-500 font-medium">Monitor and review team performance.</p>
        </div>
        
        <div className="relative">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
          <input
            type="text"
            placeholder="Search by user name..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-12 pr-6 py-3 bg-white border border-gray-200 rounded-2xl focus:ring-2 focus:ring-indigo-500 outline-none transition-all w-full md:w-80 shadow-sm"
          />
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center h-64">
          <div className="w-10 h-10 border-4 border-indigo-600/30 border-t-indigo-600 rounded-full animate-spin" />
        </div>
      ) : (
        <div className="bg-white rounded-[2.5rem] shadow-xl overflow-hidden border border-gray-100">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-gray-50/50 border-b border-gray-100">
                  <th className="px-8 py-5 text-sm font-bold text-gray-500 uppercase tracking-wider">User</th>
                  <th className="px-8 py-5 text-sm font-bold text-gray-500 uppercase tracking-wider">Date</th>
                  <th className="px-8 py-5 text-sm font-bold text-gray-500 uppercase tracking-wider">Instagram</th>
                  <th className="px-8 py-5 text-sm font-bold text-gray-500 uppercase tracking-wider">Email</th>
                  <th className="px-8 py-5 text-sm font-bold text-gray-500 uppercase tracking-wider text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {filteredSubmissions.map((submission) => (
                  <motion.tr
                    key={submission.id}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="hover:bg-indigo-50/30 transition-colors group"
                  >
                    <td className="px-8 py-6">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-indigo-100 rounded-full flex items-center justify-center text-indigo-600">
                          <UserIcon size={20} />
                        </div>
                        <span className="font-bold text-gray-900">{submission.user_name || 'Anonymous'}</span>
                      </div>
                    </td>
                    <td className="px-8 py-6">
                      <div className="flex items-center gap-2 text-gray-600">
                        <Calendar size={16} />
                        <span className="text-sm">{formatDate(submission.created_at)}</span>
                      </div>
                    </td>
                    <td className="px-8 py-6">
                      <div className="flex items-center gap-2">
                        <div className="p-1.5 bg-pink-50 text-pink-600 rounded-md">
                          <Instagram size={14} />
                        </div>
                        <span className="font-bold text-gray-900">{submission.insta_count}</span>
                        <span className="text-xs text-gray-400">posts</span>
                      </div>
                    </td>
                    <td className="px-8 py-6">
                      <div className="flex items-center gap-2">
                        <div className="p-1.5 bg-blue-50 text-blue-600 rounded-md">
                          <Mail size={14} />
                        </div>
                        <span className="font-bold text-gray-900">{submission.email_count}</span>
                        <span className="text-xs text-gray-400">emails</span>
                      </div>
                    </td>
                    <td className="px-8 py-6 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => setSelectedSubmission(submission)}
                          className="inline-flex items-center gap-2 px-4 py-2 bg-white border border-gray-200 rounded-xl text-sm font-bold text-gray-700 hover:bg-indigo-600 hover:text-white hover:border-indigo-600 transition-all shadow-sm"
                        >
                          <ImageIcon size={16} />
                          <span>View</span>
                          <ChevronRight size={14} />
                        </button>
                        <button
                          onClick={() => deleteSubmission(submission)}
                          disabled={deletingId === submission.id}
                          className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-xl transition-all disabled:opacity-50"
                          title="Delete Report"
                        >
                          {deletingId === submission.id ? (
                            <Loader2 size={18} className="animate-spin" />
                          ) : (
                            <Trash2 size={18} />
                          )}
                        </button>
                      </div>
                    </td>
                  </motion.tr>
                ))}
              </tbody>
            </table>
          </div>
          {filteredSubmissions.length === 0 && (
            <div className="p-20 text-center">
              <div className="w-16 h-16 bg-gray-50 rounded-full flex items-center justify-center mx-auto mb-4 text-gray-300">
                <Search size={32} />
              </div>
              <p className="text-gray-500 font-medium">No submissions found matching your search.</p>
            </div>
          )}
        </div>
      )}

      <div className="mt-12 flex flex-col items-center justify-center gap-3 opacity-30 grayscale hover:opacity-100 hover:grayscale-0 transition-all duration-500">
        <div className="text-[10px] font-black uppercase tracking-[0.5em] text-gray-400">
          Official Dashboard
        </div>
        <div className="text-sm font-black tracking-tighter uppercase italic text-indigo-600">
          Developed BY Sagor
        </div>
      </div>

      {/* Screenshot Gallery Modal */}
      <AnimatePresence>
        {selectedSubmission && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSelectedSubmission(null)}
              className="absolute inset-0 bg-black/80 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="relative bg-white w-full max-w-5xl max-h-[90vh] overflow-hidden rounded-[2.5rem] shadow-2xl flex flex-col"
            >
              <div className="p-6 border-b border-gray-100 flex items-center justify-between">
                <div>
                  <h3 className="text-xl font-bold text-gray-900">{selectedSubmission.user_name}'s Submission</h3>
                  <p className="text-sm text-gray-500">{formatDate(selectedSubmission.created_at)}</p>
                </div>
                <button
                  onClick={() => setSelectedSubmission(null)}
                  className="p-2 hover:bg-gray-100 rounded-full transition-colors"
                >
                  <X size={24} />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-8 space-y-10">
                {/* Instagram Proof */}
                <section>
                  <div className="flex items-center justify-between mb-6">
                    <div className="flex items-center gap-3">
                      <div className="p-2 bg-pink-50 text-pink-600 rounded-lg">
                        <Instagram size={20} />
                      </div>
                      <h4 className="text-lg font-bold text-gray-800">Instagram Proof ({selectedSubmission.insta_screenshots.length})</h4>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
                    {selectedSubmission.insta_screenshots.map((url, i) => (
                      <div key={i} className="relative group aspect-square rounded-2xl overflow-hidden bg-gray-100 border border-gray-200">
                        <img src={url} alt="" className="w-full h-full object-cover" />
                        <a
                          href={url}
                          target="_blank"
                          rel="noreferrer"
                          className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white"
                        >
                          <Download size={24} />
                        </a>
                      </div>
                    ))}
                  </div>
                  {selectedSubmission.insta_screenshots.length === 0 && (
                    <p className="text-gray-400 italic text-sm">No screenshots provided for Instagram.</p>
                  )}
                </section>

                {/* Email Proof */}
                <section>
                  <div className="flex items-center justify-between mb-6">
                    <div className="flex items-center gap-3">
                      <div className="p-2 bg-blue-50 text-blue-600 rounded-lg">
                        <Mail size={20} />
                      </div>
                      <h4 className="text-lg font-bold text-gray-800">Email Proof ({selectedSubmission.email_screenshots.length})</h4>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
                    {selectedSubmission.email_screenshots.map((url, i) => (
                      <div key={i} className="relative group aspect-square rounded-2xl overflow-hidden bg-gray-100 border border-gray-200">
                        <img src={url} alt="" className="w-full h-full object-cover" />
                        <a
                          href={url}
                          target="_blank"
                          rel="noreferrer"
                          className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white"
                        >
                          <Download size={24} />
                        </a>
                      </div>
                    ))}
                  </div>
                  {selectedSubmission.email_screenshots.length === 0 && (
                    <p className="text-gray-400 italic text-sm">No screenshots provided for Email.</p>
                  )}
                </section>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};
