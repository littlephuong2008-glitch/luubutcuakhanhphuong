import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { auth, googleProvider, rtdb } from '../lib/firebase';
import { signInWithPopup, onAuthStateChanged, User, signOut } from 'firebase/auth';
import { ref, onValue } from 'firebase/database';
import { LogIn, LogOut, Mail, Clock, User as UserIcon, Music, Eye, X } from 'lucide-react';
import { NoteEntry } from './Guestbook';
import NoteCanvas from './guestbook/NoteCanvas';

const ADMIN_EMAIL = "littlephuong2008@gmail.com";

export default function Admin() {
  const [user, setUser] = useState<User | null>(null);
  const [notes, setNotes] = useState<NoteEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedNote, setSelectedNote] = useState<NoteEntry | null>(null);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      if (currentUser && currentUser.email === ADMIN_EMAIL) {
        // Fetch notes
        const notesRef = ref(rtdb, 'notes');
        onValue(notesRef, (snapshot) => {
          const data = snapshot.val();
          if (data) {
            const list = Object.keys(data).map(key => ({
              ...data[key],
              id: key
            })).reverse();
            setNotes(list);
          } else {
            setNotes([]);
          }
          setLoading(false);
        });
      } else {
        setLoading(false);
      }
    });

    return () => unsubscribe();
  }, []);

  const handleLogin = async () => {
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (error) {
      console.error("Login error:", error);
    }
  };

  const handleLogout = () => {
    signOut(auth);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-luxury-rose flex items-center justify-center">
        <div className="w-12 h-12 border-4 border-cream border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!user || user.email !== ADMIN_EMAIL) {
    return (
      <div className="min-h-screen bg-luxury-rose flex items-center justify-center p-6 text-center">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white/10 backdrop-blur-xl p-12 rounded-[3rem] border border-white/20 shadow-2xl max-w-md w-full"
        >
          <div className="w-20 h-20 bg-sang-pink/20 rounded-full flex items-center justify-center mx-auto mb-8 text-sang-pink">
            <LogIn size={40} />
          </div>
          <h2 className="text-3xl font-serif text-cream mb-4">Khu vực dành cho Admin</h2>
          <p className="text-cream/60 mb-8 font-sans">Vui lòng đăng nhập bằng đúng tài khoản Gmail của bạn để xem lưu bút.</p>
          <button 
            onClick={handleLogin}
            className="w-full py-4 bg-cream text-luxury-rose font-bold uppercase tracking-widest rounded-2xl shadow-xl hover:scale-105 transition-transform flex items-center justify-center gap-3"
          >
            Đăng nhập với Google
          </button>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-luxury-rose pt-24 pb-40 px-6">
      <div className="max-w-7xl mx-auto">
        <header className="flex flex-col md:flex-row justify-between items-center mb-16 gap-6">
          <div>
            <h1 className="text-5xl font-serif text-cream italic mb-2">Hộp Thư Của Bạn</h1>
            <p className="text-cream/60 font-handwriting text-2xl">Đã nhận được {notes.length} bức thư ngọt ngào</p>
          </div>
          <div className="flex items-center gap-4">
            <div className="bg-white/10 px-4 py-2 rounded-full border border-white/10 flex items-center gap-2">
              <img src={user.photoURL || ''} className="w-8 h-8 rounded-full shadow-md" />
              <span className="text-xs text-cream/80 font-medium">{user.displayName}</span>
            </div>
            <button onClick={handleLogout} className="p-3 bg-white/10 text-cream rounded-full border border-white/10 hover:bg-red-500/20 transition-colors">
              <LogOut size={18} />
            </button>
          </div>
        </header>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {notes.map((note) => (
            <motion.div 
              key={note.id}
              initial={{ opacity: 0, scale: 0.9 }}
              whileInView={{ opacity: 1, scale: 1 }}
              viewport={{ once: true }}
              className="bg-white/5 backdrop-blur-md rounded-[2.5rem] p-6 border border-white/10 shadow-2xl flex flex-col gap-6 group hover:bg-white/10 transition-all cursor-pointer"
              onClick={() => setSelectedNote(note)}
            >
              <div className="flex justify-between items-center">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-sang-pink/20 rounded-full flex items-center justify-center text-sang-pink">
                    <UserIcon size={18} />
                  </div>
                  <div>
                    <h3 className="text-cream font-bold text-lg">{note.name}</h3>
                    <div className="flex items-center gap-2 text-[10px] text-cream/40 uppercase tracking-widest">
                       <Clock size={10} />
                       {note.timestamp}
                    </div>
                  </div>
                </div>
                <div className="text-sang-pink group-hover:scale-125 transition-transform">
                  <Eye size={20} />
                </div>
              </div>

              <div className="w-full aspect-[4/5] bg-white rounded-xl shadow-inner relative overflow-hidden pointer-events-none scale-[0.98] group-hover:scale-100 transition-transform">
                <NoteCanvas draft={note} isPreview={false} />
              </div>

              <div className="flex gap-4 items-center">
                <div className="flex-1 bg-white/5 p-3 rounded-2xl flex items-center gap-3 overflow-hidden">
                  <Music size={16} className="text-sang-pink flex-shrink-0" />
                  <span className="text-[10px] text-cream/40 truncate font-mono">{note.musicUrl || 'Không có nhạc'}</span>
                </div>
                <div 
                   className="w-10 h-10 rounded-full border border-white/10 flex items-center justify-center text-lg"
                   style={{ backgroundColor: note.envelopeColor }}
                >
                   💌
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      </div>

      <AnimatePresence>
        {selectedNote && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div 
               initial={{ opacity: 0 }}
               animate={{ opacity: 1 }}
               exit={{ opacity: 0 }}
               onClick={() => setSelectedNote(null)}
               className="absolute inset-0 bg-luxury-rose/95 backdrop-blur-xl"
            />
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="relative w-full max-w-[800px] aspect-[4/5] bg-white rounded-[2rem] shadow-2xl overflow-hidden"
            >
              <button 
                onClick={() => setSelectedNote(null)}
                className="absolute top-6 right-6 z-50 p-3 bg-luxury-rose text-cream rounded-full shadow-lg hover:rotate-90 transition-all border-4 border-white"
              >
                <X size={24} />
              </button>
              <NoteCanvas draft={selectedNote} isPreview={false} />
              
              {/* Optional Music Embed for Admin to listen while reading */}
              {selectedNote.musicUrl && (
                <div className="absolute bottom-6 left-6 right-6">
                   <div className="bg-white/80 backdrop-blur-md p-4 rounded-2xl border border-luxury-rose/10 flex items-center gap-4">
                      <Music className="text-luxury-rose animate-pulse" />
                      <div className="flex-1 text-[10px] uppercase font-bold tracking-widest text-luxury-rose/60 truncate">
                        {selectedNote.musicUrl}
                      </div>
                      <a href={selectedNote.musicUrl} target="_blank" rel="noopener noreferrer" className="text-xs font-bold text-luxury-rose underline">MỞ NHẠC</a>
                   </div>
                </div>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
