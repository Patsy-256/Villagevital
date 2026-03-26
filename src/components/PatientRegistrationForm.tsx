import { useState } from 'react';
import { collection, addDoc } from 'firebase/firestore';
import { db } from '../firebase';
import { User } from '../types';
import { X, UserPlus, Loader2, CheckCircle2, MapPin, Calendar, User as UserIcon } from 'lucide-react';
import { motion } from 'motion/react';

export default function PatientRegistrationForm({ user, onClose }: { user: User, onClose: () => void }) {
  const [name, setName] = useState('');
  const [age, setAge] = useState('');
  const [gender, setGender] = useState('Other');
  const [village, setVillage] = useState('');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !age || !village) return;

    setLoading(true);
    try {
      await addDoc(collection(db, 'patients'), {
        name,
        age,
        gender,
        village,
        chvId: user.uid,
        createdAt: new Date().toISOString()
      });
      setSuccess(true);
      setTimeout(() => {
        onClose();
      }, 1500);
    } catch (error) {
      console.error("Registration Error:", error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <motion.div 
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 bg-brand-ink/40 backdrop-blur-md z-[100] flex items-center justify-center p-6"
    >
      <motion.div 
        initial={{ scale: 0.9, y: 40 }}
        animate={{ scale: 1, y: 0 }}
        className="bg-white max-w-2xl w-full rounded-[64px] shadow-2xl overflow-hidden flex flex-col max-h-[90vh] border border-brand-olive/5"
      >
        <div className="p-12 border-b border-brand-olive/10 flex items-center justify-between bg-brand-ink text-white relative overflow-hidden">
          <div className="absolute top-0 right-0 w-64 h-64 bg-brand-gold opacity-10 rounded-full -mr-32 -mt-32" />
          <div className="flex items-center gap-6 relative z-10">
            <div className="w-14 h-14 bg-white/10 rounded-2xl flex items-center justify-center backdrop-blur-md">
              <UserPlus className="w-8 h-8 text-brand-gold" />
            </div>
            <div>
              <h3 className="text-3xl font-serif font-bold tracking-tight">Register Patient</h3>
              <p className="text-white/60 text-sm font-medium">Add new patient to VillageVital registry</p>
            </div>
          </div>
          <button onClick={onClose} className="p-4 hover:bg-white/10 rounded-full transition-colors relative z-10">
            <X className="w-8 h-8" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-12 space-y-10">
          {success ? (
            <motion.div 
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              className="py-20 text-center space-y-6"
            >
              <div className="w-24 h-24 bg-green-100 text-green-600 rounded-full flex items-center justify-center mx-auto soft-shadow">
                <CheckCircle2 className="w-12 h-12" />
              </div>
              <h4 className="text-3xl font-serif font-bold text-brand-ink">Registration Successful</h4>
              <p className="text-brand-olive/60 text-lg italic">The patient has been added to your registry.</p>
            </motion.div>
          ) : (
            <>
              <div className="space-y-8">
                <div>
                  <label className="block text-xs font-black text-brand-olive/40 uppercase tracking-[0.2em] mb-4 flex items-center gap-2">
                    <UserIcon className="w-4 h-4" /> Full Name
                  </label>
                  <input 
                    type="text" 
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Enter patient's full name"
                    className="w-full p-6 rounded-[32px] border border-brand-olive/10 bg-brand-cream focus:ring-4 focus:ring-brand-gold/20 outline-none text-lg font-bold text-brand-ink transition-all"
                  />
                </div>

                <div className="grid grid-cols-2 gap-8">
                  <div>
                    <label className="block text-xs font-black text-brand-olive/40 uppercase tracking-[0.2em] mb-4 flex items-center gap-2">
                      <Calendar className="w-4 h-4" /> Age
                    </label>
                    <input 
                      type="text" 
                      required
                      value={age}
                      onChange={(e) => setAge(e.target.value)}
                      placeholder="e.g. 5 years"
                      className="w-full p-6 rounded-[32px] border border-brand-olive/10 bg-brand-cream focus:ring-4 focus:ring-brand-gold/20 outline-none text-lg font-bold text-brand-ink transition-all"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-black text-brand-olive/40 uppercase tracking-[0.2em] mb-4">Gender</label>
                    <select 
                      value={gender}
                      onChange={(e) => setGender(e.target.value)}
                      className="w-full p-6 rounded-[32px] border border-brand-olive/10 bg-brand-cream focus:ring-4 focus:ring-brand-gold/20 outline-none text-lg font-bold text-brand-ink transition-all appearance-none cursor-pointer"
                    >
                      <option value="Male">Male</option>
                      <option value="Female">Female</option>
                      <option value="Other">Other</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-black text-brand-olive/40 uppercase tracking-[0.2em] mb-4 flex items-center gap-2">
                    <MapPin className="w-4 h-4" /> Village
                  </label>
                  <input 
                    type="text" 
                    required
                    value={village}
                    onChange={(e) => setVillage(e.target.value)}
                    placeholder="Enter village name"
                    className="w-full p-6 rounded-[32px] border border-brand-olive/10 bg-brand-cream focus:ring-4 focus:ring-brand-gold/20 outline-none text-lg font-bold text-brand-ink transition-all"
                  />
                </div>
              </div>

              <button 
                type="submit"
                disabled={loading}
                className="w-full bg-brand-ink text-white py-6 rounded-full font-black uppercase tracking-[0.2em] flex items-center justify-center gap-4 disabled:opacity-50 hover:bg-brand-olive transition-all transform hover:scale-[1.02] active:scale-[0.98] soft-shadow"
              >
                {loading ? <Loader2 className="w-8 h-8 animate-spin" /> : <UserPlus className="w-6 h-6 text-brand-gold" />}
                Complete Registration
              </button>
            </>
          )}
        </form>
      </motion.div>
    </motion.div>
  );
}
