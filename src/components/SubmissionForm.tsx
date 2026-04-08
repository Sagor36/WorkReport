import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { supabase } from '../lib/supabase';
import { Instagram, Mail, Upload, CheckCircle2, Loader2, Image as ImageIcon, X, MessageCircle } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

const schema = z.object({
  instaCount: z.number().min(0, 'Must be 0 or more'),
  emailCount: z.number().min(0, 'Must be 0 or more'),
});

type FormData = z.infer<typeof schema>;

export const SubmissionForm = ({ onComplete }: { onComplete?: () => void }) => {
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [instaFiles, setInstaFiles] = useState<File[]>([]);
  const [emailFiles, setEmailFiles] = useState<File[]>([]);

  const { register, handleSubmit, reset, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: {
      instaCount: 0,
      emailCount: 0
    }
  });

  const uploadFiles = async (files: File[], path: string) => {
    if (files.length === 0) return [];
    
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return [];

    const urls: string[] = [];
    for (const file of files) {
      const fileName = `${user.id}/${Date.now()}_${path}_${file.name}`;
      const { data, error } = await supabase.storage
        .from('submissions')
        .upload(fileName, file);
      
      if (error) {
        console.error('Upload error:', error);
        if (error.message.includes('Bucket not found')) {
          alert('Error: The "submissions" storage bucket was not found in your Supabase project. Please create a bucket named "submissions" in your Supabase Storage dashboard.');
          throw error;
        }
        continue;
      }

      const { data: { publicUrl } } = supabase.storage
        .from('submissions')
        .getPublicUrl(fileName);
      
      urls.push(publicUrl);
    }
    return urls;
  };

  const onSubmit = async (data: FormData) => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    setLoading(true);
    console.log('Starting submission...');
    try {
      // Upload all files
      console.log('Uploading files...');
      const instaUrls = await uploadFiles(instaFiles, 'insta');
      const emailUrls = await uploadFiles(emailFiles, 'email');
      console.log('Files uploaded successfully');

      const submissionData = {
        user_id: user.id,
        user_name: user.user_metadata?.display_name || user.email,
        insta_count: data.instaCount,
        insta_screenshots: instaUrls,
        email_count: data.emailCount,
        email_screenshots: emailUrls,
      };

      console.log('Saving to Supabase...');
      const { error: dbError } = await supabase
        .from('submissions')
        .insert([submissionData]);
      
      if (dbError) throw dbError;

      console.log('Submission saved!');
      setSuccess(true);
      reset();
      setInstaFiles([]);
      setEmailFiles([]);
      
      // Scroll to top to show success message
      window.scrollTo({ top: 0, behavior: 'smooth' });
      
      if (onComplete) {
        setTimeout(onComplete, 2000);
      } else {
        setTimeout(() => setSuccess(false), 5000);
      }
    } catch (error: any) {
      console.error('Submission error:', error);
      alert(error.message || 'An error occurred during submission');
    } finally {
      setLoading(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>, type: 'insta' | 'email') => {
    if (e.target.files) {
      const newFiles = Array.from(e.target.files);
      if (type === 'insta') setInstaFiles(prev => [...prev, ...newFiles]);
      else setEmailFiles(prev => [...prev, ...newFiles]);
    }
  };

  const removeFile = (index: number, type: 'insta' | 'email') => {
    if (type === 'insta') setInstaFiles(prev => prev.filter((_, i) => i !== index));
    else setEmailFiles(prev => prev.filter((_, i) => i !== index));
  };

  return (
    <div className="max-w-4xl mx-auto py-10 px-4">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-white rounded-[2.5rem] shadow-xl overflow-hidden border border-gray-100"
      >
        <div className="bg-indigo-600 p-8 text-white relative overflow-hidden">
          <div className="relative z-10">
            <h2 className="text-3xl font-bold mb-2">Daily Task Report</h2>
            <p className="text-indigo-100">Submit your progress for today's marketing activities.</p>
          </div>
          
          {/* Animated Branding Badge - Larger, Glowing, and Fixed Link */}
          <motion.a 
            href="https://wa.me/8801959289905"
            target="_blank"
            rel="noopener noreferrer"
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ 
              opacity: 1, 
              scale: [1, 1.03, 1],
              boxShadow: [
                "0 0 0px rgba(74, 222, 128, 0)",
                "0 0 20px rgba(74, 222, 128, 0.4)",
                "0 0 0px rgba(74, 222, 128, 0)"
              ]
            }}
            transition={{ 
              scale: { repeat: Infinity, duration: 3, ease: "easeInOut" },
              boxShadow: { repeat: Infinity, duration: 2, ease: "easeInOut" },
              opacity: { duration: 0.5 }
            }}
            className="absolute top-6 right-6 bg-white/15 backdrop-blur-lg border border-white/30 px-6 py-3 rounded-2xl hidden md:flex items-center gap-4 shadow-2xl hover:bg-white/25 transition-all group z-20 cursor-pointer"
          >
            <div className="flex flex-col items-start">
              <div className="flex items-center gap-2">
                <div className="w-2.5 h-2.5 bg-green-400 rounded-full animate-pulse shadow-[0_0_8px_#4ade80]" />
                <span className="text-[10px] font-black uppercase tracking-[0.2em] text-white/70">
                  Developer
                </span>
              </div>
              <span className="text-sm font-black tracking-tight text-white">
                Sagor Ahmed
              </span>
            </div>
            
            <div className="h-8 w-[1px] bg-white/20" />
            
            <div className="flex items-center gap-2 bg-green-500 text-white px-3 py-1.5 rounded-xl shadow-lg shadow-green-500/20 group-hover:scale-110 transition-transform">
              <svg 
                viewBox="0 0 24 24" 
                className="w-5 h-5 fill-current"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/>
              </svg>
              <span className="text-xs font-black uppercase tracking-wider">Chat</span>
            </div>
          </motion.a>

          {/* Decorative background element */}
          <div className="absolute -right-10 -top-10 w-40 h-40 bg-white/5 rounded-full blur-3xl" />
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="p-8 space-y-10">
          {/* Instagram Section */}
          <section className="space-y-6">
            <div className="flex items-center gap-3 pb-2 border-b border-gray-100">
              <div className="p-2 bg-pink-50 text-pink-600 rounded-lg">
                <Instagram size={24} />
              </div>
              <h3 className="text-xl font-bold text-gray-800">Instagram Marketing</h3>
            </div>

            <div className="grid md:grid-cols-2 gap-8">
              <div className="space-y-2">
                <label className="text-sm font-semibold text-gray-600">Count of Posts/Actions</label>
                <input
                  type="number"
                  {...register('instaCount', { valueAsNumber: true })}
                  className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none transition-all"
                  placeholder="e.g. 15"
                />
                {errors.instaCount && <p className="text-xs text-red-500">{errors.instaCount.message}</p>}
              </div>

              <div className="space-y-2">
                <label className="text-sm font-semibold text-gray-600">Upload Screenshots (10+ images)</label>
                <div className="relative group">
                  <input
                    type="file"
                    multiple
                    accept="image/*"
                    onChange={(e) => handleFileChange(e, 'insta')}
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                  />
                  <div className="w-full px-4 py-3 bg-gray-50 border-2 border-dashed border-gray-200 rounded-xl flex items-center justify-center gap-2 text-gray-400 group-hover:border-indigo-400 group-hover:text-indigo-500 transition-all">
                    <Upload size={20} />
                    <span className="text-sm font-medium">Click or drag to upload</span>
                  </div>
                </div>
                {instaFiles.length > 0 && (
                  <div className="flex flex-wrap gap-2 mt-3">
                    {instaFiles.map((file, i) => (
                      <div key={i} className="relative group">
                        <div className="w-16 h-16 bg-gray-100 rounded-lg overflow-hidden border border-gray-200">
                          <img src={URL.createObjectURL(file)} alt="" className="w-full h-full object-cover" />
                        </div>
                        <button
                          type="button"
                          onClick={() => removeFile(i, 'insta')}
                          className="absolute -top-1 -right-1 bg-red-500 text-white rounded-full p-0.5 opacity-0 group-hover:opacity-100 transition-opacity"
                        >
                          <X size={12} />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </section>

          {/* Email Section */}
          <section className="space-y-6">
            <div className="flex items-center gap-3 pb-2 border-b border-gray-100">
              <div className="p-2 bg-blue-50 text-blue-600 rounded-lg">
                <Mail size={24} />
              </div>
              <h3 className="text-xl font-bold text-gray-800">Email Marketing</h3>
            </div>

            <div className="grid md:grid-cols-2 gap-8">
              <div className="space-y-2">
                <label className="text-sm font-semibold text-gray-600">Emails Sent</label>
                <input
                  type="number"
                  {...register('emailCount', { valueAsNumber: true })}
                  className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none transition-all"
                  placeholder="e.g. 50"
                />
                {errors.emailCount && <p className="text-xs text-red-500">{errors.emailCount.message}</p>}
              </div>

              <div className="space-y-2">
                <label className="text-sm font-semibold text-gray-600">Upload Screenshots (10+ images)</label>
                <div className="relative group">
                  <input
                    type="file"
                    multiple
                    accept="image/*"
                    onChange={(e) => handleFileChange(e, 'email')}
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                  />
                  <div className="w-full px-4 py-3 bg-gray-50 border-2 border-dashed border-gray-200 rounded-xl flex items-center justify-center gap-2 text-gray-400 group-hover:border-indigo-400 group-hover:text-indigo-500 transition-all">
                    <Upload size={20} />
                    <span className="text-sm font-medium">Click or drag to upload</span>
                  </div>
                </div>
                {emailFiles.length > 0 && (
                  <div className="flex flex-wrap gap-2 mt-3">
                    {emailFiles.map((file, i) => (
                      <div key={i} className="relative group">
                        <div className="w-16 h-16 bg-gray-100 rounded-lg overflow-hidden border border-gray-200">
                          <img src={URL.createObjectURL(file)} alt="" className="w-full h-full object-cover" />
                        </div>
                        <button
                          type="button"
                          onClick={() => removeFile(i, 'email')}
                          className="absolute -top-1 -right-1 bg-red-500 text-white rounded-full p-0.5 opacity-0 group-hover:opacity-100 transition-opacity"
                        >
                          <X size={12} />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </section>

          <div className="pt-6">
            <button
              type="submit"
              disabled={loading}
              className="w-full py-4 bg-indigo-600 text-white rounded-2xl font-bold flex items-center justify-center gap-3 hover:bg-indigo-700 transition-all active:scale-[0.98] disabled:opacity-50 shadow-xl shadow-indigo-100"
            >
              {loading ? (
                <>
                  <Loader2 className="animate-spin" size={20} />
                  <span>Submitting Report...</span>
                </>
              ) : (
                <span>Submit Daily Report</span>
              )}
            </button>
          </div>

          <AnimatePresence>
            {success && (
              <motion.div
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.9 }}
                className="p-4 bg-green-50 border border-green-100 rounded-2xl flex items-center gap-3 text-green-700"
              >
                <CheckCircle2 size={24} />
                <span className="font-semibold">Report submitted successfully! Great job today.</span>
              </motion.div>
            )}
          </AnimatePresence>

          <div className="pt-4 flex items-center justify-center gap-2 text-[10px] font-bold uppercase tracking-[0.2em] text-gray-300">
            <div className="h-[1px] w-8 bg-gray-100" />
            Developed BY Sagor
            <div className="h-[1px] w-8 bg-gray-100" />
          </div>
        </form>
      </motion.div>
    </div>
  );
};
