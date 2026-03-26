import { useEffect, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, GoogleAuthProvider, signOut } from 'firebase/auth';
import { doc, getDoc, setDoc, collection, query, where, onSnapshot, orderBy, limit } from 'firebase/firestore';
import { auth, db } from './firebase';
import { User, Outbreak } from './types';
import { LogIn, LogOut, Activity, AlertTriangle, Users, MapPin, Menu, ShieldAlert, HeartPulse, ShieldCheck } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import CHVDashboard from './components/CHVDashboard';
import OfficialDashboard from './components/OfficialDashboard';

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [outbreaks, setOutbreaks] = useState<Outbreak[]>([]);
  const [activeTab, setActiveTab] = useState<'dashboard' | 'outbreaks' | 'patients'>('dashboard');
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      try {
        if (firebaseUser) {
          const userDoc = await getDoc(doc(db, 'users', firebaseUser.uid));
          if (userDoc.exists()) {
            setUser(userDoc.data() as User);
          } else {
            const newUser: User = {
              uid: firebaseUser.uid,
              email: firebaseUser.email || '',
              displayName: firebaseUser.displayName || '',
              role: 'chv',
              district: 'Kampala',
              createdAt: new Date().toISOString(),
            };
            await setDoc(doc(db, 'users', firebaseUser.uid), newUser);
            setUser(newUser);
          }
        } else {
          setUser(null);
        }
      } catch (err) {
        console.error("Auth Error:", err);
        setError("Failed to initialize user session. Please try again.");
      } finally {
        setLoading(false);
      }
    });

    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (!user) return;

    const q = query(
      collection(db, 'outbreaks'),
      where('status', '==', 'active'),
      orderBy('createdAt', 'desc'),
      limit(10)
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Outbreak));
      setOutbreaks(data);
    }, (error) => {
      console.error("Firestore Error: ", JSON.stringify({
        error: error.message,
        operationType: 'list',
        path: 'outbreaks',
        authInfo: { userId: auth.currentUser?.uid }
      }));
    });

    return () => unsubscribe();
  }, [user]);

  const handleLogin = async () => {
    const provider = new GoogleAuthProvider();
    try {
      await signInWithPopup(auth, provider);
    } catch (error) {
      console.error("Login Error:", error);
    }
  };

  const handleLogout = () => signOut(auth);

  if (loading) {
    return (
      <div className="min-h-screen bg-brand-cream flex items-center justify-center">
        <motion.div 
          animate={{ scale: [1, 1.1, 1], opacity: [0.5, 1, 0.5] }}
          transition={{ repeat: Infinity, duration: 2 }}
          className="flex flex-col items-center gap-6"
        >
          <div className="w-16 h-16 bg-brand-olive rounded-full flex items-center justify-center soft-shadow">
            <HeartPulse className="w-8 h-8 text-white" />
          </div>
          <p className="font-serif italic text-brand-olive text-lg tracking-wide">
            {error ? "Initialization Error" : "Initializing Health Agent..."}
          </p>
          {error && (
            <div className="bg-red-50 border border-red-100 p-4 rounded-2xl text-red-600 text-sm max-w-xs text-center">
              {error}
              <button 
                onClick={() => window.location.reload()}
                className="block w-full mt-2 font-bold underline"
              >
                Reload App
              </button>
            </div>
          )}
        </motion.div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-brand-cream flex items-center justify-center p-6 bg-[radial-gradient(circle_at_top_right,_var(--color-brand-gold)_0%,_transparent_40%)]">
        <motion.div 
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          className="max-w-xl w-full bg-white rounded-[48px] p-12 md:p-16 shadow-2xl border border-brand-olive/5 text-center relative overflow-hidden"
        >
          <div className="absolute top-0 left-0 w-full h-2 bg-brand-gold" />
          <div className="w-24 h-24 bg-brand-olive rounded-[32px] flex items-center justify-center mx-auto mb-10 soft-shadow rotate-3">
            <ShieldAlert className="w-12 h-12 text-white" />
          </div>
          <h1 className="text-5xl font-serif font-bold text-brand-ink mb-6 tracking-tight">VillageVital- AI</h1>
          <p className="text-brand-olive/70 mb-12 text-lg leading-relaxed max-w-md mx-auto">
            A specialized intelligence layer for rural health workers, providing instant diagnostics and outbreak surveillance.
          </p>
          <button 
            onClick={handleLogin}
            className="w-full bg-brand-ink text-white py-5 rounded-full font-bold flex items-center justify-center gap-4 hover:bg-brand-olive transition-all transform hover:scale-[1.02] active:scale-[0.98] soft-shadow"
          >
            <LogIn className="w-6 h-6" />
            Sign in with Google
          </button>
          <p className="mt-8 text-xs text-brand-olive/40 uppercase tracking-[0.2em] font-bold">Secure Access Only</p>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-brand-cream flex font-sans">
      {/* Sidebar */}
      <AnimatePresence>
        {(isSidebarOpen || window.innerWidth >= 1024) && (
          <motion.aside 
            initial={{ x: -320 }}
            animate={{ x: 0 }}
            exit={{ x: -320 }}
            className="fixed lg:static inset-y-0 left-0 w-80 bg-white border-r border-brand-olive/10 z-50 flex flex-col soft-shadow"
          >
            <div className="p-10 flex items-center gap-4">
              <div className="w-12 h-12 bg-brand-olive rounded-2xl flex items-center justify-center soft-shadow">
                <ShieldAlert className="w-7 h-7 text-white" />
              </div>
              <div className="flex flex-col">
                <span className="font-serif font-bold text-2xl text-brand-ink leading-none">Village</span>
                <span className="font-serif italic text-brand-gold text-lg leading-none">Vital AI</span>
              </div>
            </div>

            <nav className="flex-1 px-6 space-y-3">
              <SidebarItem 
                icon={<Activity className="w-5 h-5" />} 
                label="Dashboard" 
                active={activeTab === 'dashboard'} 
                onClick={() => { setActiveTab('dashboard'); setIsSidebarOpen(false); }} 
              />
              <SidebarItem 
                icon={<AlertTriangle className="w-5 h-5" />} 
                label="Outbreaks" 
                active={activeTab === 'outbreaks'} 
                onClick={() => { setActiveTab('outbreaks'); setIsSidebarOpen(false); }} 
              />
              <SidebarItem 
                icon={<Users className="w-5 h-5" />} 
                label="Patients" 
                active={activeTab === 'patients'} 
                onClick={() => { setActiveTab('patients'); setIsSidebarOpen(false); }} 
              />
            </nav>

            <div className="p-8">
              <div className="bg-brand-cream rounded-[32px] p-6 mb-6 border border-brand-olive/5">
                <div className="flex items-center gap-4 mb-4">
                  <div className="w-12 h-12 bg-brand-olive rounded-full flex items-center justify-center text-white font-bold text-lg soft-shadow">
                    {user.displayName?.[0] || 'U'}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-bold text-brand-ink truncate">{user.displayName}</p>
                    <p className="text-[10px] text-brand-gold uppercase tracking-widest font-black">{user.role}</p>
                  </div>
                </div>
                <button 
                  onClick={handleLogout}
                  className="w-full flex items-center justify-center gap-2 text-brand-olive/60 hover:text-red-600 transition-colors text-sm font-bold py-2 border-t border-brand-olive/10 mt-2"
                >
                  <LogOut className="w-4 h-4" />
                  Logout
                </button>
              </div>
            </div>
          </motion.aside>
        )}
      </AnimatePresence>

      {/* Main Content */}
      <main className="flex-1 flex flex-col min-w-0 relative">
        <header className="h-24 bg-white/80 backdrop-blur-md border-b border-brand-olive/10 flex items-center justify-between px-8 lg:px-16 sticky top-0 z-40">
          <div className="flex items-center gap-6">
            <button 
              onClick={() => setIsSidebarOpen(true)}
              className="lg:hidden p-3 bg-brand-cream rounded-2xl text-brand-olive"
            >
              <Menu className="w-6 h-6" />
            </button>
            <div>
              <h2 className="text-3xl font-serif font-bold text-brand-ink capitalize tracking-tight">{activeTab}</h2>
              <p className="text-xs text-brand-olive/50 font-bold uppercase tracking-widest mt-1">
                {user.district} District • {new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric' })}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-6">
            {outbreaks.length > 0 && (
              <motion.div 
                animate={{ scale: [1, 1.05, 1] }}
                transition={{ repeat: Infinity, duration: 2 }}
                className="flex items-center gap-3 bg-red-50 text-red-600 px-6 py-3 rounded-full text-sm font-black uppercase tracking-wider border border-red-100"
              >
                <div className="w-2 h-2 bg-red-600 rounded-full animate-ping" />
                {outbreaks.length} Active Alerts
              </motion.div>
            )}
          </div>
        </header>

        <div className="flex-1 overflow-y-auto p-8 lg:p-16">
          <div className="max-w-7xl mx-auto">
            {activeTab === 'dashboard' && (
              user.role === 'chv' ? <CHVDashboard user={user} /> : <OfficialDashboard user={user} />
            )}
            {activeTab === 'outbreaks' && (
              <div className="space-y-10">
                <div className="flex flex-col gap-2">
                  <h3 className="text-4xl font-serif font-bold text-brand-ink">Surveillance Network</h3>
                  <p className="text-brand-olive/60 text-lg">Real-time disease tracking across the district.</p>
                </div>
                <div className="grid gap-6">
                  {outbreaks.map(outbreak => (
                    <OutbreakCard key={outbreak.id} outbreak={outbreak} />
                  ))}
                  {outbreaks.length === 0 && (
                    <div className="bg-white p-20 rounded-[48px] text-center border-2 border-dashed border-brand-olive/10">
                      <div className="w-20 h-20 bg-brand-cream rounded-full flex items-center justify-center mx-auto mb-6">
                        <ShieldCheck className="w-10 h-10 text-brand-olive/20" />
                      </div>
                      <p className="text-brand-olive/40 font-serif italic text-xl">The region is currently stable. No active outbreaks.</p>
                    </div>
                  )}
                </div>
              </div>
            )}
            {activeTab === 'patients' && (
              <div className="bg-white rounded-[48px] p-20 text-center border border-brand-olive/5 soft-shadow">
                <div className="w-24 h-24 bg-brand-cream rounded-[32px] flex items-center justify-center mx-auto mb-8">
                  <Users className="w-12 h-12 text-brand-olive/20" />
                </div>
                <h3 className="text-3xl font-serif font-bold text-brand-ink mb-4">Patient Registry</h3>
                <p className="text-brand-olive/60 max-w-md mx-auto">The centralized patient management system is currently being synchronized with district records.</p>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}

function SidebarItem({ icon, label, active, onClick }: { icon: any, label: string, active: boolean, onClick: () => void }) {
  return (
    <button 
      onClick={onClick}
      className={`w-full flex items-center gap-5 p-5 rounded-[24px] transition-all relative group ${
        active 
          ? 'bg-brand-ink text-white soft-shadow' 
          : 'text-brand-olive hover:bg-brand-olive/5'
      }`}
    >
      <div className={`${active ? 'text-brand-gold' : 'text-brand-olive/40 group-hover:text-brand-olive'}`}>
        {icon}
      </div>
      <span className="font-bold tracking-tight">{label}</span>
      {active && (
        <motion.div 
          layoutId="sidebar-active"
          className="absolute left-0 w-1.5 h-6 bg-brand-gold rounded-r-full"
        />
      )}
    </button>
  );
}

function OutbreakCard({ outbreak }: { outbreak: Outbreak }) {
  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-white p-10 rounded-[40px] border border-red-100 flex flex-col md:flex-row md:items-center justify-between gap-8 soft-shadow relative overflow-hidden group"
    >
      <div className="absolute top-0 left-0 w-2 h-full bg-red-600" />
      <div className="flex items-center gap-8">
        <div className="w-20 h-20 bg-red-50 rounded-[28px] flex items-center justify-center text-red-600 group-hover:scale-110 transition-transform">
          <AlertTriangle className="w-10 h-10" />
        </div>
        <div>
          <div className="flex items-center gap-3 mb-2">
            <h4 className="text-2xl font-serif font-bold text-brand-ink">{outbreak.disease} Alert</h4>
            <span className="px-3 py-1 bg-red-600 text-white text-[10px] font-black rounded-full uppercase tracking-widest">
              {outbreak.status}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-6 text-brand-olive/60">
            <span className="flex items-center gap-2 font-medium">
              <MapPin className="w-4 h-4 text-brand-gold" />
              {outbreak.location.village}, {outbreak.location.district}
            </span>
            <span className="flex items-center gap-2 font-medium">
              <Users className="w-4 h-4 text-brand-gold" />
              {outbreak.count} confirmed cases
            </span>
          </div>
        </div>
      </div>
      <div className="flex flex-col items-end">
        <p className="text-[10px] uppercase tracking-[0.2em] text-brand-olive/40 font-black mb-2">Last Updated</p>
        <p className="text-brand-ink font-bold">{new Date(outbreak.updatedAt).toLocaleDateString()}</p>
      </div>
    </motion.div>
  );
}
