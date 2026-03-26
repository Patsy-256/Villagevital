import { useState, useRef } from 'react';
import { collection, addDoc } from 'firebase/firestore';
import { db } from '../firebase';
import { User, Patient } from '../types';
import { X, Camera, Loader2, CheckCircle2, AlertTriangle, RefreshCw, Scan, Image as ImageIcon, Activity, Plus } from 'lucide-react';
import { motion } from 'motion/react';
import { detectMalnutrition } from '../services/aiService';
import ReactMarkdown from 'react-markdown';

export default function MalnutritionDetection({ user, patients, onClose, onRegisterNew }: { user: User, patients: Patient[], onClose: () => void, onRegisterNew: () => void }) {
  const [selectedPatientId, setSelectedPatientId] = useState('');
  const [image, setImage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [analysis, setAnalysis] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isCameraActive, setIsCameraActive] = useState(false);

  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        setIsCameraActive(true);
      }
    } catch (err) {
      console.error("Camera Error:", err);
      alert("Could not access camera. Please check permissions.");
    }
  };

  const stopCamera = () => {
    if (videoRef.current && videoRef.current.srcObject) {
      const stream = videoRef.current.srcObject as MediaStream;
      stream.getTracks().forEach(track => track.stop());
      setIsCameraActive(false);
    }
  };

  const captureImage = () => {
    if (videoRef.current && canvasRef.current) {
      const context = canvasRef.current.getContext('2d');
      if (context) {
        canvasRef.current.width = videoRef.current.videoWidth;
        canvasRef.current.height = videoRef.current.videoHeight;
        context.drawImage(videoRef.current, 0, 0);
        const dataUrl = canvasRef.current.toDataURL('image/jpeg');
        setImage(dataUrl);
        stopCamera();
      }
    }
  };

  const handleAnalyze = async () => {
    if (!image || !selectedPatientId) return;
    setLoading(true);
    try {
      const result = await detectMalnutrition(image);
      setAnalysis(result);
    } catch (error) {
      console.error("AI Analysis Error:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    if (!analysis || !selectedPatientId) return;
    setSaving(true);
    try {
      const patient = patients.find(p => p.id === selectedPatientId);
      
      let location = { latitude: 0, longitude: 0 };
      try {
        const pos = await new Promise<GeolocationPosition>((resolve, reject) => {
          navigator.geolocation.getCurrentPosition(resolve, reject);
        });
        location = { latitude: pos.coords.latitude, longitude: pos.coords.longitude };
      } catch (e) {}

      const diagData = {
        patientId: selectedPatientId,
        chvId: user.uid,
        symptoms: ['Malnutrition Scan'],
        diagnosis: analysis.split('\n')[0] || 'Malnutrition Analysis',
        malnutritionStatus: analysis.split('\n')[0].replace('Status: ', '') || 'Unknown',
        malnutritionAnalysis: analysis,
        location,
        createdAt: new Date().toISOString()
      };

      await addDoc(collection(db, 'diagnostics'), diagData);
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
        <div className="p-12 border-b border-brand-olive/10 flex items-center justify-between bg-orange-600 text-white relative overflow-hidden">
          <div className="absolute top-0 right-0 w-64 h-64 bg-white opacity-10 rounded-full -mr-32 -mt-32" />
          <div className="flex items-center gap-6 relative z-10">
            <div className="w-14 h-14 bg-white/10 rounded-2xl flex items-center justify-center backdrop-blur-md">
              <Camera className="w-8 h-8" />
            </div>
            <div>
              <h3 className="text-3xl font-serif font-bold tracking-tight">Malnutrition Scan</h3>
              <p className="text-white/60 text-sm font-medium">Computer vision assessment</p>
            </div>
          </div>
          <button onClick={() => { stopCamera(); onClose(); }} className="p-4 hover:bg-white/10 rounded-full transition-colors relative z-10">
            <X className="w-8 h-8" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-12 space-y-12">
          {!analysis ? (
            <>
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
                  className="w-full p-6 rounded-[32px] border border-brand-olive/10 bg-brand-cream focus:ring-4 focus:ring-brand-gold/20 outline-none text-lg font-bold text-brand-ink appearance-none cursor-pointer"
                >
                  <option value="">Choose a patient...</option>
                  {patients.map(p => (
                    <option key={p.id} value={p.id}>{p.name} ({p.age}) - {p.village}</option>
                  ))}
                </select>
              </section>

              <div className="aspect-video bg-brand-cream rounded-[48px] overflow-hidden relative border-2 border-dashed border-brand-olive/10 flex items-center justify-center soft-shadow">
                {isCameraActive ? (
                  <video 
                    ref={videoRef} 
                    autoPlay 
                    playsInline 
                    className="w-full h-full object-cover"
                  />
                ) : image ? (
                  <img src={image} alt="Captured" className="w-full h-full object-cover" />
                ) : (
                  <div className="text-center p-12">
                    <div className="w-20 h-20 bg-white rounded-full flex items-center justify-center mx-auto mb-6 soft-shadow">
                      <ImageIcon className="w-10 h-10 text-brand-olive/20" />
                    </div>
                    <p className="text-brand-olive/40 font-serif italic text-xl">Ready for visual assessment.</p>
                  </div>
                )}

                <div className="absolute bottom-10 left-1/2 -translate-x-1/2 flex gap-4">
                  {!isCameraActive && !image && (
                    <button 
                      onClick={startCamera}
                      className="bg-brand-ink text-white px-10 py-4 rounded-full font-black uppercase tracking-widest flex items-center gap-3 shadow-2xl transform hover:scale-105 transition-all"
                    >
                      <Camera className="w-6 h-6 text-brand-gold" />
                      Start Camera
                    </button>
                  )}
                  {isCameraActive && (
                    <button 
                      onClick={captureImage}
                      className="bg-white text-brand-ink px-10 py-4 rounded-full font-black uppercase tracking-widest flex items-center gap-3 shadow-2xl transform hover:scale-105 transition-all"
                    >
                      <Scan className="w-6 h-6 text-orange-600" />
                      Capture Photo
                    </button>
                  )}
                  {image && !isCameraActive && (
                    <button 
                      onClick={() => { setImage(null); startCamera(); }}
                      className="bg-white text-brand-ink px-10 py-4 rounded-full font-black uppercase tracking-widest flex items-center gap-3 shadow-2xl transform hover:scale-105 transition-all"
                    >
                      <RefreshCw className="w-6 h-6 text-orange-600" />
                      Retake
                    </button>
                  )}
                </div>
              </div>

              <canvas ref={canvasRef} className="hidden" />
            </>
          ) : (
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="space-y-10"
            >
              <div className="bg-orange-50 border border-orange-100 p-10 rounded-[48px] flex items-start gap-8">
                <div className="w-16 h-16 bg-orange-600 rounded-2xl flex items-center justify-center text-white soft-shadow shrink-0">
                  <CheckCircle2 className="w-10 h-10" />
                </div>
                <div>
                  <h4 className="font-serif font-bold text-orange-900 text-3xl mb-2">Analysis Complete</h4>
                  <p className="text-orange-700 text-lg">The AI has analyzed the image for malnutrition markers.</p>
                </div>
              </div>

              <div className="markdown-body bg-brand-cream p-12 rounded-[48px] border border-brand-olive/5 soft-shadow">
                <ReactMarkdown>{analysis}</ReactMarkdown>
              </div>
            </motion.div>
          )}
        </div>

        <div className="p-12 border-t border-brand-olive/10 bg-brand-cream flex gap-6">
          {!analysis ? (
            <button 
              onClick={handleAnalyze}
              disabled={loading || !selectedPatientId || !image}
              className="flex-1 bg-orange-600 text-white py-6 rounded-full font-black uppercase tracking-[0.2em] flex items-center justify-center gap-4 disabled:opacity-50 hover:bg-orange-700 transition-all transform hover:scale-[1.02] active:scale-[0.98] soft-shadow"
            >
              {loading ? <Loader2 className="w-8 h-8 animate-spin" /> : <Activity className="w-6 h-6" />}
              Analyze for Malnutrition
            </button>
          ) : (
            <>
              <button 
                onClick={() => setAnalysis(null)}
                className="flex-1 bg-white text-brand-olive border border-brand-olive/10 py-6 rounded-full font-black uppercase tracking-[0.2em] hover:bg-brand-cream transition-colors"
              >
                Back to Scan
              </button>
              <button 
                onClick={handleSave}
                disabled={saving}
                className="flex-1 bg-orange-600 text-white py-6 rounded-full font-black uppercase tracking-[0.2em] flex items-center justify-center gap-4 disabled:opacity-50 soft-shadow hover:bg-orange-700 transition-all"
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
