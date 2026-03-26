import { useState } from 'react';
import { collection, addDoc, serverTimestamp, query, where, getDocs, updateDoc, doc } from 'firebase/firestore';
import { db } from '../firebase';
import { User, Patient, Diagnostic } from '../types';
import { X, Activity, Send, Loader2, AlertTriangle, CheckCircle2, MapPin, Plus } from 'lucide-react';
import { motion } from 'motion/react';
import { diagnoseSymptoms } from '../services/aiService';
import ReactMarkdown from 'react-markdown';

export default function DiagnosticForm({ user, patients, onClose, onRegisterNew }: { user: User, patients: Patient[], onClose: () => void, onRegisterNew: () => void }) {
  const [selectedPatientId, setSelectedPatientId] = useState('');
  const [symptoms, setSymptoms] = useState<string[]>([]);
  const [currentSymptom, setCurrentSymptom] = useState('');
  const [loading, setLoading] = useState(false);
  const [diagnosis, setDiagnosis] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const commonSymptoms = ['Fever', 'Cough', 'Diarrhea', 'Headache', 'Vomiting', 'Chills', 'Fatigue', 'Shortness of Breath'];

  const toggleSymptom = (s: string) => {
    if (symptoms.includes(s)) {
      setSymptoms(symptoms.filter(x => x !== s));
    } else {
      setSymptoms([...symptoms, s]);
    }
  };

  const handleDiagnose = async () => {
    if (!selectedPatientId || symptoms.length === 0) return;
    setLoading(true);
    try {
      const result = await diagnoseSymptoms(symptoms);
      setDiagnosis(result);
    } catch (error) {
      console.error("AI Diagnosis Error:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    if (!diagnosis || !selectedPatientId) return;
    setSaving(true);
    try {
      const patient = patients.find(p => p.id === selectedPatientId);
      
      // Get current location
      let location = { latitude: 0, longitude: 0 };
      try {
        const pos = await new Promise<GeolocationPosition>((resolve, reject) => {
          navigator.geolocation.getCurrentPosition(resolve, reject);
        });
        location = { latitude: pos.coords.latitude, longitude: pos.coords.longitude };
      } catch (e) {
        console.warn("Location access denied");
      }

      const diagData = {
        patientId: selectedPatientId,
        chvId: user.uid,
        symptoms,
        diagnosis,
        malnutritionStatus: 'Normal', // Default
        location,
        createdAt: new Date().toISOString()
      };

      await addDoc(collection(db, 'diagnostics'), diagData);

      // Check for outbreak triggers (Malaria/Pneumonia)
      const diagLower = diagnosis.toLowerCase();
      if (diagLower.includes('malaria') || diagLower.includes('pneumonia')) {
        const disease = diagLower.includes('malaria') ? 'Malaria' : 'Pneumonia';
        
        // Check if outbreak already exists in this village/district
        const q = query(
          collection(db, 'outbreaks'),
          where('disease', '==', disease),
          where('location.village', '==', patient?.village || 'Unknown'),
          where('status', '==', 'active')
        );
        
        const snapshot = await getDocs(q);
        if (snapshot.empty) {
          await addDoc(collection(db, 'outbreaks'), {
            disease,
            location: {
              latitude: location.latitude,
              longitude: location.longitude,
              village: patient?.village || 'Unknown',
              district: user.district || 'Unknown'
            },
            count: 1,
            status: 'active',
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
          });
        } else {
          const outbreakDoc = snapshot.docs[0];
          await updateDoc(doc(db, 'outbreaks', outbreakDoc.id), {
            count: outbreakDoc.data().count + 1,
            updatedAt: new Date().toISOString()
          });
        }
      }

      onClose();
    } catch (error) {
      console.error("Save Error:", error);
    } finally {
      setSaving(false);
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
        className="bg-white max-w-3xl w-full rounded-[64px] shadow-2xl overflow-hidden flex flex-col max-h-[90vh] border border-brand-olive/5"
      >
        <div className="p-12 border-b border-brand-olive/10 flex items-center justify-between bg-brand-olive text-white relative overflow-hidden">
          <div className="absolute top-0 right-0 w-64 h-64 bg-brand-gold opacity-10 rounded-full -mr-32 -mt-32" />
          <div className="flex items-center gap-6 relative z-10">
            <div className="w-14 h-14 bg-white/10 rounded-2xl flex items-center justify-center backdrop-blur-md">
              <Activity className="w-8 h-8" />
            </div>
            <div>
              <h3 className="text-3xl font-serif font-bold tracking-tight">AI Diagnostic</h3>
              <p className="text-white/60 text-sm font-medium">Symptom analysis for rural health</p>
            </div>
          </div>
          <button onClick={onClose} className="p-4 hover:bg-white/10 rounded-full transition-colors relative z-10">
            <X className="w-8 h-8" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-12 space-y-12">
          {!diagnosis ? (
            <>
              {/* Patient Selection */}
              <section>
                <div className="flex items-center justify-between mb-6">
                  <label className="block text-xs font-black text-brand-olive/40 uppercase tracking-[0.2em]">Select Patient</label>
                  <button 
                    onClick={onRegisterNew}
                    className="text-[10px] font-black text-brand-gold uppercase tracking-widest hover:text-brand-ink transition-colors flex items-center gap-2"
                  >
                    <Plus className="w-3 h-3" /> Register New
                  </button>
                </div>
                <select 
                  value={selectedPatientId}
                  onChange={(e) => setSelectedPatientId(e.target.value)}
                  className="w-full p-6 rounded-[32px] border border-brand-olive/10 bg-brand-cream focus:ring-4 focus:ring-brand-gold/20 outline-none text-lg font-bold text-brand-ink transition-all appearance-none cursor-pointer"
                >
                  <option value="">Choose a patient...</option>
                  {patients.map(p => (
                    <option key={p.id} value={p.id}>{p.name} ({p.age}) - {p.village}</option>
                  ))}
                </select>
              </section>

              {/* Symptoms Selection */}
              <section>
                <label className="block text-xs font-black text-brand-olive/40 uppercase tracking-[0.2em] mb-6">Recorded Symptoms</label>
                <div className="flex flex-wrap gap-3 mb-8">
                  {commonSymptoms.map(s => (
                    <button 
                      key={s}
                      onClick={() => toggleSymptom(s)}
                      className={`px-6 py-3 rounded-full text-sm font-black uppercase tracking-widest transition-all ${
                        symptoms.includes(s) 
                          ? 'bg-brand-ink text-white soft-shadow' 
                          : 'bg-brand-cream text-brand-olive hover:bg-brand-olive/10'
                      }`}
                    >
                      {s}
                    </button>
                  ))}
                </div>
                <div className="flex gap-4">
                  <input 
                    type="text" 
                    value={currentSymptom}
                    onChange={(e) => setCurrentSymptom(e.target.value)}
                    placeholder="Other symptom..."
                    className="flex-1 p-6 rounded-[32px] border border-brand-olive/10 bg-brand-cream outline-none focus:ring-4 focus:ring-brand-gold/20 transition-all font-bold text-brand-ink"
                    onKeyPress={(e) => {
                      if (e.key === 'Enter' && currentSymptom) {
                        setSymptoms([...symptoms, currentSymptom]);
                        setCurrentSymptom('');
                      }
                    }}
                  />
                  <button 
                    onClick={() => {
                      if (currentSymptom) {
                        setSymptoms([...symptoms, currentSymptom]);
                        setCurrentSymptom('');
                      }
                    }}
                    className="p-6 bg-brand-olive text-white rounded-[32px] soft-shadow hover:bg-brand-ink transition-colors"
                  >
                    <Plus className="w-8 h-8" />
                  </button>
                </div>
              </section>

              {symptoms.length > 0 && (
                <div className="flex flex-wrap gap-3">
                  {symptoms.map(s => (
                    <span key={s} className="px-5 py-2 bg-brand-gold/10 text-brand-gold text-xs font-black uppercase tracking-widest rounded-full flex items-center gap-3">
                      {s}
                      <X className="w-4 h-4 cursor-pointer hover:text-brand-ink" onClick={() => toggleSymptom(s)} />
                    </span>
                  ))}
                </div>
              )}
            </>
          ) : (
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="space-y-10"
            >
              <div className="bg-green-50 border border-green-100 p-10 rounded-[48px] flex items-start gap-8">
                <div className="w-16 h-16 bg-green-600 rounded-2xl flex items-center justify-center text-white soft-shadow shrink-0">
                  <CheckCircle2 className="w-10 h-10" />
                </div>
                <div>
                  <h4 className="font-serif font-bold text-green-900 text-3xl mb-2">Diagnostic Complete</h4>
                  <p className="text-green-700 text-lg">The AI has analyzed the symptoms. Please review the findings below.</p>
                </div>
              </div>

              <div className="markdown-body bg-brand-cream p-12 rounded-[48px] border border-brand-olive/5 soft-shadow">
                <ReactMarkdown>{diagnosis}</ReactMarkdown>
              </div>

              {diagnosis.toLowerCase().includes('malaria') && (
                <div className="bg-red-50 border border-red-100 p-10 rounded-[48px] flex items-start gap-8">
                  <div className="w-16 h-16 bg-red-600 rounded-2xl flex items-center justify-center text-white soft-shadow shrink-0">
                    <AlertTriangle className="w-10 h-10" />
                  </div>
                  <div>
                    <h4 className="font-serif font-bold text-red-900 text-3xl mb-2">Outbreak Alert</h4>
                    <p className="text-red-700 text-lg">This diagnosis will trigger an immediate alert to district officials for surveillance.</p>
                  </div>
                </div>
              )}
            </motion.div>
          )}
        </div>

        <div className="p-12 border-t border-brand-olive/10 bg-brand-cream flex gap-6">
          {!diagnosis ? (
            <button 
              onClick={handleDiagnose}
              disabled={loading || !selectedPatientId || symptoms.length === 0}
              className="flex-1 bg-brand-ink text-white py-6 rounded-full font-black uppercase tracking-[0.2em] flex items-center justify-center gap-4 disabled:opacity-50 hover:bg-brand-olive transition-all transform hover:scale-[1.02] active:scale-[0.98] soft-shadow"
            >
              {loading ? <Loader2 className="w-8 h-8 animate-spin" /> : <Send className="w-6 h-6" />}
              Generate AI Diagnosis
            </button>
          ) : (
            <>
              <button 
                onClick={() => setDiagnosis(null)}
                className="flex-1 bg-white text-brand-olive border border-brand-olive/10 py-6 rounded-full font-black uppercase tracking-[0.2em] hover:bg-brand-cream transition-colors"
              >
                Back to Symptoms
              </button>
              <button 
                onClick={handleSave}
                disabled={saving}
                className="flex-1 bg-brand-olive text-white py-6 rounded-full font-black uppercase tracking-[0.2em] flex items-center justify-center gap-4 disabled:opacity-50 soft-shadow hover:bg-brand-ink transition-all"
              >
                {saving ? <Loader2 className="w-8 h-8 animate-spin" /> : <CheckCircle2 className="w-6 h-6" />}
                Save to Record
              </button>
            </>
          )}
        </div>
      </motion.div>
    </motion.div>
  );
}
