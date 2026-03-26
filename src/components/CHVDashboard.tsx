import { useState, useEffect } from 'react';
import { collection, query, where, orderBy, limit, onSnapshot, addDoc } from 'firebase/firestore';
import { db } from '../firebase';
import { User, Patient, Diagnostic } from '../types';
import { Plus, ChevronRight, Activity, Camera, Users, HeartPulse, MapPin, Calendar, UserPlus } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import DiagnosticForm from './DiagnosticForm';
import MalnutritionDetection from './MalnutritionDetection';
import PatientRegistrationForm from './PatientRegistrationForm';

export default function CHVDashboard({ user }: { user: User }) {
  const [patients, setPatients] = useState<Patient[]>([]);
  const [diagnostics, setDiagnostics] = useState<Diagnostic[]>([]);
  const [showDiagnosticForm, setShowDiagnosticForm] = useState(false);
  const [showMalnutritionForm, setShowMalnutritionForm] = useState(false);
  const [showRegistrationForm, setShowRegistrationForm] = useState(false);

  useEffect(() => {
    const q = query(
      collection(db, 'patients'),
      where('chvId', '==', user.uid),
      orderBy('createdAt', 'desc'),
      limit(100) // Increased limit to ensure patients are available for diagnosis
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      setPatients(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Patient)));
    });

    return () => unsubscribe();
  }, [user.uid]);

  useEffect(() => {
    const q = query(
      collection(db, 'diagnostics'),
      where('chvId', '==', user.uid),
      orderBy('createdAt', 'desc'),
      limit(5)
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      setDiagnostics(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Diagnostic)));
    });

    return () => unsubscribe();
  }, [user.uid]);

  const handleNewPatient = () => {
    setShowRegistrationForm(true);
  };

  return (
    <div className="space-y-16">
      {/* Hero Welcome */}
      <section className="relative overflow-hidden bg-brand-ink rounded-[48px] p-12 md:p-16 text-white soft-shadow">
        <div className="absolute top-0 right-0 w-1/2 h-full bg-[radial-gradient(circle_at_center,_var(--color-brand-gold)_0%,_transparent_70%)] opacity-20" />
        <div className="relative z-10 max-w-2xl">
          <h2 className="text-5xl font-serif font-bold mb-6 leading-tight">Good morning,<br />{user.displayName}</h2>
          <p className="text-white/60 text-lg mb-10 leading-relaxed">
            You have registered <span className="text-brand-gold font-bold">{patients.length} patients</span> this week. 
            Your work in <span className="text-brand-gold font-bold">{user.district}</span> is making a difference.
          </p>
          <div className="flex flex-wrap gap-4">
            <button 
              onClick={() => setShowDiagnosticForm(true)}
              className="bg-brand-gold text-brand-ink px-8 py-4 rounded-full font-bold flex items-center gap-3 hover:bg-white transition-all transform hover:scale-105 active:scale-95"
            >
              <HeartPulse className="w-5 h-5" />
              Start New Diagnosis
            </button>
            <button 
              onClick={handleNewPatient}
              className="bg-white/10 backdrop-blur-md text-white border border-white/20 px-8 py-4 rounded-full font-bold flex items-center gap-3 hover:bg-white/20 transition-all"
            >
              <Plus className="w-5 h-5" />
              Register Patient
            </button>
          </div>
        </div>
      </section>

      {/* Quick Access Grid */}
      <section>
        <div className="flex items-center justify-between mb-8">
          <h3 className="text-2xl font-serif font-bold text-brand-ink">Health Services</h3>
          <div className="h-px flex-1 bg-brand-olive/10 mx-8" />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <ServiceCard 
            icon={<Camera className="w-8 h-8" />} 
            title="Malnutrition Scan" 
            desc="Use AI vision to detect MAM/SAM in children under 5." 
            onClick={() => setShowMalnutritionForm(true)}
            accent="bg-orange-50 text-orange-600"
          />
          <ServiceCard 
            icon={<Users className="w-8 h-8" />} 
            title="Community Outreach" 
            desc="Track household visits and health education sessions." 
            onClick={() => {}}
            accent="bg-blue-50 text-blue-600"
          />
          <ServiceCard 
            icon={<Activity className="w-8 h-8" />} 
            title="Symptom Checker" 
            desc="Analyze complex symptoms for Malaria and Pneumonia." 
            onClick={() => setShowDiagnosticForm(true)}
            accent="bg-green-50 text-green-600"
          />
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-16">
        {/* Recent Patients */}
        <section>
          <div className="flex items-center justify-between mb-8">
            <h3 className="text-2xl font-serif font-bold text-brand-ink">Recent Patients</h3>
            <button className="text-xs font-black text-brand-gold uppercase tracking-[0.2em] hover:text-brand-olive transition-colors">View Directory</button>
          </div>
          <div className="bg-white rounded-[40px] overflow-hidden border border-brand-olive/5 soft-shadow">
            {patients.slice(0, 5).map((patient, i) => (
              <motion.div 
                key={patient.id} 
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.1 }}
                className={`p-8 flex items-center justify-between hover:bg-brand-cream transition-all cursor-pointer group ${i !== patients.length - 1 ? 'border-b border-brand-olive/5' : ''}`}
              >
                <div className="flex items-center gap-6">
                  <div className="w-16 h-16 bg-brand-cream rounded-2xl flex items-center justify-center text-brand-olive font-serif font-bold text-2xl soft-shadow group-hover:bg-brand-gold group-hover:text-brand-ink transition-colors">
                    {patient.name[0]}
                  </div>
                  <div>
                    <h4 className="text-xl font-bold text-brand-ink group-hover:text-brand-olive transition-colors">{patient.name}</h4>
                    <div className="flex items-center gap-4 mt-1 text-sm text-brand-olive/50">
                      <span className="flex items-center gap-1.5 font-medium">
                        <Calendar className="w-3.5 h-3.5" />
                        {patient.age}
                      </span>
                      <span className="flex items-center gap-1.5 font-medium">
                        <MapPin className="w-3.5 h-3.5" />
                        {patient.village}
                      </span>
                    </div>
                  </div>
                </div>
                <div className="w-10 h-10 rounded-full bg-brand-cream flex items-center justify-center group-hover:bg-brand-ink group-hover:text-white transition-all">
                  <ChevronRight className="w-5 h-5" />
                </div>
              </motion.div>
            ))}
            {patients.length === 0 && (
              <div className="p-20 text-center text-brand-olive/30 italic font-serif text-lg">No patients registered in this cycle.</div>
            )}
          </div>
        </section>

        {/* Recent Diagnostics History */}
        <section>
          <div className="flex items-center justify-between mb-8">
            <h3 className="text-2xl font-serif font-bold text-brand-ink">Diagnostic History</h3>
            <button className="text-xs font-black text-brand-gold uppercase tracking-[0.2em] hover:text-brand-olive transition-colors">Full Logs</button>
          </div>
          <div className="space-y-6">
            {diagnostics.map((diag, i) => (
              <motion.div 
                key={diag.id} 
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: i * 0.1 }}
                className="bg-white p-8 rounded-[40px] border border-brand-olive/5 soft-shadow hover:border-brand-gold/30 transition-all group"
              >
                <div className="flex items-center justify-between mb-6">
                  <div className="flex items-center gap-3">
                    <div className="w-2 h-2 bg-brand-gold rounded-full" />
                    <span className="text-[10px] font-black text-brand-olive/40 uppercase tracking-[0.2em]">
                      {new Date(diag.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                    </span>
                  </div>
                  <span className={`px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest ${
                    diag.diagnosis.toLowerCase().includes('malaria') ? 'bg-red-50 text-red-600' : 'bg-green-50 text-green-600'
                  }`}>
                    {diag.diagnosis.split(':')[0]}
                  </span>
                </div>
                <p className="text-brand-ink font-serif text-lg leading-relaxed mb-6 group-hover:text-brand-olive transition-colors">
                  {diag.diagnosis.split('\n')[0].replace('Diagnosis: ', '')}
                </p>
                <div className="flex flex-wrap gap-2">
                  {diag.symptoms.slice(0, 3).map(s => (
                    <span key={s} className="px-3 py-1 bg-brand-cream text-brand-olive/60 text-[10px] font-bold rounded-full uppercase tracking-wider">
                      {s}
                    </span>
                  ))}
                  {diag.symptoms.length > 3 && (
                    <span className="px-3 py-1 bg-brand-cream text-brand-olive/60 text-[10px] font-bold rounded-full uppercase tracking-wider">
                      +{diag.symptoms.length - 3} more
                    </span>
                  )}
                </div>
              </motion.div>
            ))}
            {diagnostics.length === 0 && (
              <div className="bg-white p-20 rounded-[40px] text-center border border-brand-olive/5 italic text-brand-olive/30 font-serif text-lg">
                No diagnostic records found.
              </div>
            )}
          </div>
        </section>
      </div>

      {/* Modals */}
      <AnimatePresence>
        {showRegistrationForm && (
          <PatientRegistrationForm 
            user={user} 
            onClose={() => setShowRegistrationForm(false)} 
          />
        )}
        {showDiagnosticForm && (
          <DiagnosticForm 
            user={user} 
            patients={patients}
            onClose={() => setShowDiagnosticForm(false)} 
            onRegisterNew={() => {
              setShowDiagnosticForm(false);
              setShowRegistrationForm(true);
            }}
          />
        )}
        {showMalnutritionForm && (
          <MalnutritionDetection 
            user={user} 
            patients={patients}
            onClose={() => setShowMalnutritionForm(false)} 
            onRegisterNew={() => {
              setShowMalnutritionForm(false);
              setShowRegistrationForm(true);
            }}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

function ServiceCard({ icon, title, desc, onClick, accent }: { icon: any, title: string, desc: string, onClick: () => void, accent: string }) {
  return (
    <motion.button 
      whileHover={{ y: -8 }}
      whileTap={{ scale: 0.98 }}
      onClick={onClick}
      className="bg-white p-10 rounded-[48px] text-left border border-brand-olive/5 soft-shadow hover:shadow-2xl transition-all group relative overflow-hidden"
    >
      <div className={`absolute top-0 right-0 w-32 h-32 ${accent} opacity-5 rounded-full -mr-16 -mt-16 group-hover:scale-150 transition-transform duration-500`} />
      <div className={`w-16 h-16 ${accent} rounded-[24px] flex items-center justify-center mb-8 soft-shadow group-hover:rotate-6 transition-transform`}>
        {icon}
      </div>
      <h4 className="text-2xl font-serif font-bold text-brand-ink mb-4">{title}</h4>
      <p className="text-brand-olive/60 text-sm leading-relaxed">{desc}</p>
    </motion.button>
  );
}
