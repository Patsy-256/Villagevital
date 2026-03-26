import { useState, useEffect } from 'react';
import { collection, query, orderBy, limit, onSnapshot, doc, updateDoc } from 'firebase/firestore';
import { db } from '../firebase';
import { User, Outbreak, Diagnostic } from '../types';
import { AlertTriangle, MapPin, Users, CheckCircle2, Activity, TrendingUp, ShieldCheck, ChevronRight, Clock, ShieldAlert } from 'lucide-react';
import { motion } from 'motion/react';

export default function OfficialDashboard({ user }: { user: User }) {
  const [outbreaks, setOutbreaks] = useState<Outbreak[]>([]);
  const [recentDiagnostics, setRecentDiagnostics] = useState<Diagnostic[]>([]);
  const [stats, setStats] = useState({ totalCases: 0, activeOutbreaks: 0, resolvedOutbreaks: 0 });

  useEffect(() => {
    const q = query(
      collection(db, 'outbreaks'),
      orderBy('createdAt', 'desc')
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Outbreak));
      setOutbreaks(data);
      setStats({
        totalCases: data.reduce((acc, curr) => acc + curr.count, 0),
        activeOutbreaks: data.filter(o => o.status === 'active').length,
        resolvedOutbreaks: data.filter(o => o.status === 'resolved').length
      });
    });

    return () => unsubscribe();
  }, []);

  useEffect(() => {
    const q = query(
      collection(db, 'diagnostics'),
      orderBy('createdAt', 'desc'),
      limit(10)
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      setRecentDiagnostics(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Diagnostic)));
    });

    return () => unsubscribe();
  }, []);

  const handleUpdateStatus = async (id: string, status: 'active' | 'contained' | 'resolved') => {
    await updateDoc(doc(db, 'outbreaks', id), {
      status,
      updatedAt: new Date().toISOString()
    });
  };

  return (
    <div className="space-y-16">
      {/* Stats Overview */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        <StatCard 
          icon={<AlertTriangle className="w-8 h-8" />} 
          label="Active Outbreaks" 
          value={stats.activeOutbreaks} 
          color="text-red-600 bg-red-50"
          desc="Immediate response required"
        />
        <StatCard 
          icon={<TrendingUp className="w-8 h-8" />} 
          label="Total Cases Tracked" 
          value={stats.totalCases} 
          color="text-blue-600 bg-blue-50"
          desc="Cumulative across district"
        />
        <StatCard 
          icon={<ShieldCheck className="w-8 h-8" />} 
          label="Resolved Outbreaks" 
          value={stats.resolvedOutbreaks} 
          color="text-green-600 bg-green-50"
          desc="Successfully contained"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-16">
        {/* Active Outbreaks List */}
        <div className="lg:col-span-2 space-y-10">
          <div className="flex items-center justify-between">
            <h3 className="text-3xl font-serif font-bold text-brand-ink">District Surveillance</h3>
            <div className="h-px flex-1 bg-brand-olive/10 mx-8" />
            <button className="text-xs font-black text-brand-gold uppercase tracking-[0.2em]">Map View</button>
          </div>
          
          <div className="space-y-6">
            {outbreaks.filter(o => o.status !== 'resolved').map((outbreak, i) => (
              <motion.div 
                key={outbreak.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.1 }}
                className="bg-white p-10 rounded-[48px] border border-brand-olive/5 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-10 soft-shadow hover:shadow-2xl transition-all group relative overflow-hidden"
              >
                <div className={`absolute top-0 left-0 w-2 h-full ${outbreak.status === 'active' ? 'bg-red-600' : 'bg-orange-600'}`} />
                <div className="flex items-center gap-8">
                  <div className={`w-20 h-20 rounded-[28px] flex items-center justify-center ${
                    outbreak.status === 'active' ? 'bg-red-50 text-red-600' : 'bg-orange-50 text-orange-600'
                  }`}>
                    <AlertTriangle className="w-10 h-10" />
                  </div>
                  <div>
                    <h4 className="text-2xl font-serif font-bold text-brand-ink mb-2">{outbreak.disease}</h4>
                    <div className="flex flex-wrap gap-6 text-sm text-brand-olive/60 font-medium">
                      <span className="flex items-center gap-2">
                        <MapPin className="w-4 h-4 text-brand-gold" />
                        {outbreak.location.village}, {outbreak.location.district}
                      </span>
                      <span className="flex items-center gap-2">
                        <Users className="w-4 h-4 text-brand-gold" />
                        {outbreak.count} cases
                      </span>
                      <span className="flex items-center gap-2">
                        <Clock className="w-4 h-4 text-brand-gold" />
                        {new Date(outbreak.updatedAt).toLocaleTimeString()}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  {outbreak.status === 'active' && (
                    <button 
                      onClick={() => handleUpdateStatus(outbreak.id, 'contained')}
                      className="px-8 py-3 bg-orange-50 text-orange-600 rounded-full text-sm font-black uppercase tracking-widest hover:bg-orange-100 transition-colors"
                    >
                      Contain
                    </button>
                  )}
                  <button 
                    onClick={() => handleUpdateStatus(outbreak.id, 'resolved')}
                    className="px-8 py-3 bg-green-50 text-green-600 rounded-full text-sm font-black uppercase tracking-widest hover:bg-green-100 transition-colors"
                  >
                    Resolve
                  </button>
                </div>
              </motion.div>
            ))}
            {outbreaks.length === 0 && (
              <div className="bg-white p-24 rounded-[48px] text-center border border-brand-olive/5 italic text-brand-olive/30 font-serif text-xl">
                No outbreaks currently reported in the district.
              </div>
            )}
          </div>
        </div>

        {/* Recent Activity Feed */}
        <div className="space-y-10">
          <div className="flex items-center justify-between">
            <h3 className="text-2xl font-serif font-bold text-brand-ink">Live Feed</h3>
            <div className="w-2 h-2 bg-brand-gold rounded-full animate-pulse" />
          </div>
          <div className="space-y-6">
            {recentDiagnostics.map((diag, i) => (
              <motion.div 
                key={diag.id} 
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.1 }}
                className="bg-white p-8 rounded-[40px] border border-brand-olive/5 soft-shadow hover:border-brand-gold/30 transition-all group"
              >
                <div className="flex items-center justify-between mb-4">
                  <span className="text-[10px] font-black text-brand-olive/40 uppercase tracking-[0.2em]">
                    {new Date(diag.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                  <div className="flex items-center gap-1.5 text-[10px] text-brand-gold font-black uppercase tracking-widest">
                    <MapPin className="w-3 h-3" />
                    GPS: {diag.location.latitude.toFixed(2)}, {diag.location.longitude.toFixed(2)}
                  </div>
                </div>
                <p className="text-lg font-bold text-brand-ink mb-2 group-hover:text-brand-olive transition-colors leading-tight">
                  {diag.diagnosis.split(':')[0]}
                </p>
                <div className="flex flex-wrap gap-2">
                  {diag.symptoms.slice(0, 2).map(s => (
                    <span key={s} className="text-[10px] text-brand-olive/50 font-bold uppercase tracking-wider">#{s}</span>
                  ))}
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function StatCard({ icon, label, value, color, desc }: { icon: any, label: string, value: number, color: string, desc: string }) {
  return (
    <div className="bg-white p-10 rounded-[48px] border border-brand-olive/5 shadow-sm flex flex-col gap-8 soft-shadow relative overflow-hidden group">
      <div className={`absolute top-0 right-0 w-32 h-32 ${color} opacity-5 rounded-full -mr-16 -mt-16 group-hover:scale-150 transition-transform duration-700`} />
      <div className={`w-16 h-16 ${color} rounded-[24px] flex items-center justify-center soft-shadow group-hover:rotate-6 transition-transform`}>
        {icon}
      </div>
      <div>
        <p className="text-[10px] font-black text-brand-olive/40 uppercase tracking-[0.2em] mb-2">{label}</p>
        <p className="text-5xl font-serif font-bold text-brand-ink mb-2">{value}</p>
        <p className="text-xs text-brand-olive/60 font-medium">{desc}</p>
      </div>
    </div>
  );
}
