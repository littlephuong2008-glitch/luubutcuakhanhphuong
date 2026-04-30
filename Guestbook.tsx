import { useState, useRef, useEffect, ChangeEvent } from 'react';
import { useSearchParams } from 'react-router-dom';
import { motion, AnimatePresence } from 'motion/react';
import { rtdb } from './firebase';
import { ref, push, onValue } from 'firebase/database';
import {
 Plus,
 Image as ImageIcon,
 Music,
 Check,
 X,
 Sparkles,
 Heart
} from 'lucide-react';
import NoteCanvas from './NoteCanvas';
import SignaturePad from './SignaturePad';
import DecorToolbar from './DecorToolbar';


export type FilterType = 'none' | 'sepia' | 'grayscale' | 'warm' | 'grain' | 'polaroid-grain' | 'kodak' | 'fuji' | 'cinematic';
export type FrameType = 'none' | 'polaroid' | 'film' | 'tape' | 'ornate' | 'washi' | 'stamp' | 'canvas' | 'glitch' | 'gold-leaf';


export interface StickerItem {
 id: string;
 src: string;
 x: number;
 y: number;
 size: number;
}


export interface PhotoItem {
 id: string;
 src: string;
 x: number;
 y: number;
 size: number;
 rotation: number;
 filter: FilterType;
 frame: FrameType;
}


export interface SignatureItem {
 id: string;
 data: string;
 x: number;
 y: number;
 size: number;
}


export interface TextItem {
 id: string;
 text: string;
 x: number;
 y: number;
 size: number;
 fontFamily: string;
 color: string;
 align?: 'left' | 'center' | 'right';
 isBold?: boolean;
 isItalic?: boolean;
}


export interface NoteEntry {
 id: string;
 name: string;
 message: string;
 envelopeMessage: string;
 bgColor: string;
 textColor: string;
 texts: TextItem[];
 stickers: StickerItem[];
 photos: PhotoItem[];
 signatures: SignatureItem[];
 textPos: { x: number; y: number };
 textSize: number;
 fontFamily: string;
 isBold?: boolean;
 isItalic?: boolean;
 timestamp: string;
 musicUrl?: string;
 envelopeColor: string;
 envelopeEffect: string;
 effectColor: string;
 stampUrl?: string;
}


type GuestbookStep = 'writing' | 'enveloping' | 'submitting' | 'done';


interface Props {
 currentDraft: Omit<NoteEntry, 'id' | 'timestamp'>;
 setDraft: (d: any) => void;
 onResetDraft: () => void;
 showSignaturePad: () => void;
}


const EFFECTS = [
 { id: 'heart', icon: '❤️' },
 { id: 'star', icon: '⭐' },
 { id: 'sparkles', icon: '✨' },
 { id: 'bubble', icon: '🫧' },
 { id: 'flower', icon: '🌸' },
 { id: 'butterfly', icon: '🦋' }
];


const ENVELOPE_COLORS = [
 { name: 'Trắng', color: '#FFFFFF' },
 { name: 'Be', color: '#FAF9F6' },
 { name: 'Hồng Nhạt', color: '#FCE4EC' },
 { name: 'Xanh Baby', color: '#E3F2FD' },
 { name: 'Tím Lavender', color: '#F3E5F5' },
 { name: 'Xanh Mint', color: '#E8F5E9' }
];


function getEmbedUrl(url: string) {
 if (!url) return '';
 if (url.includes('youtube.com') || url.includes('youtu.be')) {
   const id = url.includes('v=') ? url.split('v=')[1]?.split('&')[0] : url.split('/').pop();
   return `https://www.youtube.com/embed/${id}?autoplay=1&loop=1&playlist=${id}`;
 }
 if (url.includes('spotify.com')) {
   const parts = url.split('/');
   const id = parts.pop();
   const type = parts.pop();
   return `https://open.spotify.com/embed/${type}/${id}?utm_source=generator&autoplay=1`;
 }
 return '';
}


// ─── Modal Admin: trải nghiệm y hệt user ──────────────────────────────────
function AdminLetterModal({ note, onClose }: { note: NoteEntry; onClose: () => void }) {
 const [envelopeOpened, setEnvelopeOpened] = useState(false);
 const [glitterVisible, setGlitterVisible] = useState(false);
 const embedUrl = getEmbedUrl(note.musicUrl || '');


 useEffect(() => {
   const handleKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
   window.addEventListener('keydown', handleKey);
   return () => window.removeEventListener('keydown', handleKey);
 }, [onClose]);


 return (
<div
  className="fixed inset-0 flex items-center justify-center p-4 overflow-y-auto"
  style={{ backgroundColor: 'rgba(0,0,0,0.90)', zIndex: 9999 }}
>
     {/* Nhạc tự động phát khi mở thư */}
     {envelopeOpened && embedUrl && (
       <div className="absolute opacity-0 pointer-events-none w-0 h-0 overflow-hidden">
         <iframe
           width="1"
           height="1"
           src={embedUrl}
           allow="autoplay; encrypted-media"
         />
       </div>
     )}


     {/* Nút đóng */}
     <button
       onClick={onClose}
       className="absolute top-6 right-6 flex items-center gap-2 text-white/50 hover:text-white text-[11px] uppercase tracking-widest transition-all"
       style={{ zIndex: 10000 }}
     >
       <X size={16} /> Đóng (ESC)
     </button>


     {/* PHONG BAO */}
     <AnimatePresence>
       {!envelopeOpened && (
         <motion.div
           key="envelope"
           initial={{ scale: 0.85, opacity: 0 }}
           animate={{ scale: 1, opacity: 1 }}
           exit={{ scale: 1.15, opacity: 0, y: -220 }}
           transition={{ type: 'spring', stiffness: 200, damping: 20 }}
           className="relative z-10 cursor-pointer"
           style={{ transform: 'rotate(1deg)' }}
           onClick={() => {
             setGlitterVisible(true);
             setTimeout(() => setEnvelopeOpened(true), 1200);
           }}
         >
           <div
             className="rounded-xl shadow-2xl relative flex flex-col items-center justify-center overflow-hidden"
             style={{
               backgroundColor: note.envelopeColor || '#FFFFFF',
               width: 'min(500px, 90vw)',
               aspectRatio: '1.4/1',
             }}
           >
             {/* Flap */}
             <div className="absolute top-0 inset-x-0 h-1/2 bg-white/10 origin-top rounded-t-xl" />


             {/* Nội dung */}
             <div className="text-[#a85f6e] font-handwriting text-3xl space-y-4 text-center px-12 z-10">
               <p className="opacity-40 text-sm uppercase tracking-widest font-sans font-bold">To: Khánh Phương</p>
               <p className="border-b border-[#a85f6e]/20 pb-2 italic">{note.envelopeMessage || 'Gửi lời thương yêu nhất'}</p>
               <p className="opacity-40 text-sm uppercase tracking-widest font-sans font-bold">From: {note.name}</p>
             </div>


             {/* Tem */}
             <div className="absolute top-8 right-8 w-16 h-20 bg-white p-1 shadow-lg border border-neutral-100" style={{ transform: 'rotate(6deg)' }}>
               {note.stampUrl ? (
                 <img src={note.stampUrl} className="w-full h-full object-cover" />
               ) : (
                 <div className="w-full h-full bg-[#a85f6e]/10 flex items-center justify-center text-[#a85f6e]">
                   <Heart size={20} />
                 </div>
               )}
               <div className="absolute -top-1 -left-1 w-full h-full border border-dashed border-[#a85f6e]/30 pointer-events-none" />
             </div>


             {/* Hiệu ứng glitter */}
             {glitterVisible && (
               <div className="absolute inset-0 pointer-events-none overflow-hidden rounded-xl">
                 {[...Array(30)].map((_, i) => (
                   <motion.div
                     key={i}
                     initial={{ opacity: 0, scale: 0, top: '50%', left: '50%' }}
                     animate={{
                       opacity: [0, 1, 0],
                       scale: [1, 2, 1],
                       top: `${Math.random() * 100}%`,
                       left: `${Math.random() * 100}%`,
                     }}
                     transition={{ duration: 2, delay: Math.random() * 0.5 }}
                     className="absolute text-2xl"
                   >
                     {EFFECTS.find(e => e.id === note.envelopeEffect)?.icon || '✨'}
                   </motion.div>
                 ))}
               </div>
             )}


             {/* Nhạc indicator */}
             {note.musicUrl && (
               <div className="absolute bottom-10 left-8 flex items-center gap-2 text-[#a85f6e]/40 text-[9px] uppercase tracking-wider font-sans font-bold">
                 <Music size={11} />
                 <span>Có kèm bài hát</span>
               </div>
             )}


             <p className="absolute bottom-4 left-0 right-0 text-center text-[#a85f6e]/35 text-[9px] uppercase tracking-[0.4em] animate-bounce">
               Bấm để mở lưu bút
             </p>
           </div>
         </motion.div>
       )}
     </AnimatePresence>


     {/* NỘI DUNG THƯ */}
     {envelopeOpened && (
       <motion.div
 initial={{ opacity: 0, y: 60 }}
 animate={{ opacity: 1, y: 0 }}
 transition={{ type: 'spring', stiffness: 180, damping: 22 }}
 className="relative z-10 w-full flex flex-col items-center px-4 py-8"
 style={{ 
  maxHeight: '95vh',
  overflowY: 'auto',
  overflowX: 'hidden',
  maxWidth: '860px',
  paddingBottom: '2rem',
}}
 onClick={(e) => e.stopPropagation()}
>
  
         <div className="mb-5 text-center">
           <h2 className="text-3xl font-serif text-white italic mb-1">Lưu bút từ {note.name}</h2>
           <p className="text-white/40 text-[11px] uppercase tracking-widest">{note.timestamp}</p>
           {note.musicUrl && (
             <div className="mt-2 flex items-center justify-center gap-2 text-[10px]">
               <Music size={12} className="text-sang-pink animate-pulse" />
               <span className="text-white/40 truncate max-w-[280px]">{note.musicUrl}</span>
             </div>
           )}
         </div>


         {/* Canvas — max-w-[500px] để khớp tỉ lệ với lúc user viết */}
         <div
 className="bg-white rounded-2xl shadow-2xl w-full"
 style={{
   maxWidth: '800px',
   minHeight: '600px',   // chiều cao tối thiểu
   position: 'relative',
   overflow: 'visible',  // ← quan trọng: không cắt nội dung
 }}
>
 <NoteCanvas draft={note} isPreview={false} />
</div>


         <p className="mt-4 text-white/20 text-[10px] uppercase tracking-widest">
           Nhấn ESC hoặc nút Đóng để thoát
         </p>
       </motion.div>
     )}
   </div>
 );
}


// ══════════════════════════════════════════════════════════════════════════════
export default function Guestbook({ currentDraft, setDraft, onResetDraft, showSignaturePad }: Props) {
 const [searchParams] = useSearchParams();
 const isAdminParam = searchParams.get('view') === 'admin';
 const [adminNotes, setAdminNotes] = useState<NoteEntry[]>([]);
 const [isFetching, setIsFetching] = useState(isAdminParam);
 const [selectedNote, setSelectedNote] = useState<NoteEntry | null>(null);


 const [submittedNote, setSubmittedNote] = useState<NoteEntry | null>(null);
 const [step, setStep] = useState<GuestbookStep>('writing');
 const [envelopeOpened, setEnvelopeOpened] = useState(false);
 const [glitterVisible, setGlitterVisible] = useState(false);
 const fileInputRef = useRef<HTMLInputElement>(null);


 useEffect(() => {
   if (!isAdminParam) return;
   const notesRef = ref(rtdb, 'notes');
   const unsubscribe = onValue(notesRef, (snapshot) => {
     const data = snapshot.val();
     if (data) {
       const notesList: NoteEntry[] = Object.keys(data).map(key => ({
         ...data[key],
         id: key
       })).reverse();
       setAdminNotes(notesList);
     } else {
       setAdminNotes([]);
     }
     setIsFetching(false);
   });
   return () => unsubscribe();
 }, [isAdminParam]);


 // ─── ADMIN VIEW ────────────────────────────────────────────────────────────
 if (isAdminParam) {
   return (
     <div className="bg-luxury-rose min-h-screen pt-32 pb-40 px-4">
       {selectedNote && (
         <AdminLetterModal note={selectedNote} onClose={() => setSelectedNote(null)} />
       )}


       <div className="max-w-[1400px] mx-auto">
         <div className="flex flex-col items-center mb-20 text-center">
           <h1 className="text-5xl font-serif text-cream italic mb-4">Kho Tàng Lưu Bút</h1>
           <p className="text-cream/60 font-handwriting text-2xl">
             Tổng cộng đã nhận được {adminNotes.length} lưu bút từ bạn bè
           </p>
         </div>


         {isFetching ? (
           <div className="flex justify-center py-20">
             <div className="w-12 h-12 border-4 border-sang-pink border-t-transparent rounded-full animate-spin" />
           </div>
         ) : (
           <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-12">
             {adminNotes.map((note) => (
               <motion.div
                 key={note.id}
                 initial={{ opacity: 0, y: 20 }}
                 whileInView={{ opacity: 1, y: 0 }}
                 viewport={{ once: true }}
                 className="cursor-pointer hover:-translate-y-2 transition-all duration-300"
                 onClick={() => setSelectedNote(note)}
               >
                 <div className="flex justify-between text-[10px] text-white/30 mb-2 px-2 uppercase tracking-widest">
                   <span>{note.timestamp}</span>
                   <span className="text-sang-pink">Từ: {note.name}</span>
                 </div>


                 {/* Preview phong bao nhỏ */}
                 <div
                   className="w-full rounded-2xl shadow-xl relative flex flex-col items-center justify-center overflow-hidden border border-white/10 hover:shadow-2xl transition-shadow"
                   style={{ backgroundColor: note.envelopeColor || '#FFFFFF', aspectRatio: '1.4/1' }}
                 >
                   <div className="absolute top-5 right-6 w-12 h-16 bg-white shadow-md border border-dashed border-[#a85f6e]/20 flex items-center justify-center" style={{ transform: 'rotate(6deg)' }}>
                     {note.stampUrl ? (
                       <img src={note.stampUrl} className="w-full h-full object-cover" />
                     ) : (
                       <Heart size={14} className="text-[#a85f6e]/40" />
                     )}
                   </div>


                   <div className="text-center space-y-1 px-8">
                     <p className="text-[#a85f6e]/50 text-[9px] font-bold tracking-[0.3em] uppercase">To: Khánh Phương</p>
                     <p className="text-[#a85f6e] font-handwriting text-2xl italic py-1 border-y border-[#a85f6e]/15">
                       {note.envelopeMessage || note.name}
                     </p>
                     <p className="text-[#a85f6e]/50 text-[9px] font-bold tracking-[0.3em] uppercase">From: {note.name}</p>
                   </div>


                   {note.musicUrl && (
                     <div className="absolute bottom-4 left-4 flex items-center gap-1 text-[#a85f6e]/40 text-[8px] uppercase tracking-wider">
                       <Music size={10} />
                       <span>Có nhạc</span>
                     </div>
                   )}


                   <p className="absolute bottom-3 right-0 left-0 text-center text-[#a85f6e]/30 text-[8px] uppercase tracking-[0.3em]">
                     Bấm để mở
                   </p>
                 </div>
               </motion.div>
             ))}
           </div>
         )}
       </div>
     </div>
   );
 }


 // ─── DONE VIEW ─────────────────────────────────────────────────────────────
 if (submittedNote && step === 'done') {
   const embedUrl = getEmbedUrl(submittedNote.musicUrl || '');
   return (
     <motion.div
       initial={{ opacity: 0 }}
       animate={{ opacity: 1 }}
       className="min-h-screen bg-luxury-rose pt-12 pb-32 px-6 -mt-12 flex flex-col items-center justify-center text-center relative overflow-hidden"
     >
       {embedUrl && (
         <div className="absolute opacity-0 pointer-events-none w-0 h-0 overflow-hidden">
           <iframe width="1" height="1" src={embedUrl} allow="autoplay; encrypted-media" />
         </div>
       )}
       <div className="absolute inset-0 z-0 pointer-events-none">
         {[...Array(6)].map((_, i) => (
           <motion.div
             key={i}
             className="absolute rounded-full bg-sang-pink/10 blur-[100px]"
             animate={{ x: [Math.random() * 500, Math.random() * -500], y: [Math.random() * 500, Math.random() * -500], scale: [1, 1.5, 1] }}
             transition={{ duration: 10 + i * 2, repeat: Infinity, ease: "linear" }}
             style={{ width: 400 + i * 100, height: 400 + i * 100, top: '30%', left: '40%' }}
           />
         ))}
       </div>
       <AnimatePresence>
         {!envelopeOpened && (
           <motion.div
             key="envelope"
             initial={{ scale: 0.8, opacity: 0 }}
             animate={{ scale: 1, opacity: 1 }}
             exit={{ scale: 1.2, opacity: 0, y: -200 }}
             className="relative z-50 transform rotate-1"
             onClick={() => { setGlitterVisible(true); setTimeout(() => setEnvelopeOpened(true), 1200); }}
           >
             <div className="w-[500px] h-[350px] rounded-xl shadow-2xl relative flex flex-col items-center justify-center cursor-pointer group" style={{ backgroundColor: submittedNote.envelopeColor }}>
               <div className="absolute top-0 inset-x-0 h-1/2 bg-white/10 origin-top group-hover:rotate-x-20 rounded-t-xl transition-transform" />
               <div className="text-luxury-rose font-handwriting text-3xl space-y-4 text-center px-12">
                 <p className="opacity-40 text-sm uppercase tracking-widest font-sans font-bold">To: Khánh Phương</p>
                 <p className="border-b border-luxury-rose/20 pb-2 italic">{submittedNote.envelopeMessage || 'Gửi lời thương yêu nhất'}</p>
                 <p className="opacity-40 text-sm uppercase tracking-widest font-sans font-bold">From: {submittedNote.name}</p>
               </div>
               <div className="absolute top-8 right-8 w-16 h-20 bg-white p-1 shadow-lg transform rotate-6">
                 {submittedNote.stampUrl ? (
                   <img src={submittedNote.stampUrl} className="w-full h-full object-cover" />
                 ) : (
                   <div className="w-full h-full bg-luxury-rose/10 flex items-center justify-center text-luxury-rose"><Heart size={20} /></div>
                 )}
                 <div className="absolute -top-1 -left-1 w-full h-full border border-dashed border-luxury-rose/30 pointer-events-none" />
               </div>
               {glitterVisible && (
                 <div className="absolute inset-0 pointer-events-none overflow-hidden rounded-xl">
                   {[...Array(30)].map((_, i) => (
                     <motion.div
                       key={i}
                       initial={{ opacity: 0, scale: 0, top: '50%', left: '50%' }}
                       animate={{ opacity: [0, 1, 0], scale: [1, 2, 1], top: `${Math.random() * 100}%`, left: `${Math.random() * 100}%` }}
                       transition={{ duration: 2, delay: Math.random() * 0.5 }}
                       className="absolute text-2xl"
                     >
                       {EFFECTS.find(e => e.id === submittedNote.envelopeEffect)?.icon || '✨'}
                     </motion.div>
                   ))}
                 </div>
               )}
               <div className="absolute bottom-6 font-sans font-bold text-[10px] uppercase tracking-[0.4em] opacity-40 animate-bounce">Bấm để mở lưu bút</div>
             </div>
           </motion.div>
         )}
       </AnimatePresence>
       {envelopeOpened && (
         <motion.div initial={{ opacity: 0, y: 50 }} animate={{ opacity: 1, y: 0 }} className="relative z-10 w-full max-w-5xl flex flex-col items-center pb-20">
           <div className="mb-8 text-center">
             <h2 className="text-4xl font-serif text-cream mb-2 italic">Lưu bút từ {submittedNote.name}</h2>
             <p className="text-cream/60 font-handwriting text-xl">kphuong đã nhận được lưu bút ngọt ngào từ bạn và sẽ dành 24 giờ tiếp theo để đọc đi đọc lại nó.</p>
           </div>
           <div className="w-full max-w-[800px] aspect-[4/5] bg-white rounded-lg shadow-2xl relative border-8 border-white/5 overflow-hidden mx-auto">
             <NoteCanvas draft={submittedNote} isPreview={false} />
           </div>
           <button onClick={() => { setSubmittedNote(null); setStep('writing'); setEnvelopeOpened(false); setGlitterVisible(false); }} className="mt-12 px-10 py-4 bg-cream text-luxury-rose font-bold uppercase tracking-widest rounded-full shadow-lg hover:scale-105 transition-transform border border-luxury-rose/20">
             Viết thêm một bản lưu bút khác
           </button>
         </motion.div>
       )}
     </motion.div>
   );
 }


 // ─── WRITING / ENVELOPING VIEW ─────────────────────────────────────────────
 const handleStepChange = async (nextStep: GuestbookStep) => {
   if (nextStep === 'submitting') {
     const newEntry: NoteEntry = { ...currentDraft, timestamp: new Date().toLocaleString() } as NoteEntry;
     try {
       const notesRef = ref(rtdb, 'notes');
       await push(notesRef, newEntry);
       setSubmittedNote(newEntry);
       setStep('done');
       onResetDraft();
     } catch (error) {
       console.error("Firebase error:", error);
       alert("Gặp lỗi khi gửi lưu bút. Vui lòng thử lại!");
     }
   } else {
     setStep(nextStep);
   }
 };


 const handleStampUpload = (e: ChangeEvent<HTMLInputElement>) => {
   const file = e.target.files?.[0];
   if (file) {
     const reader = new FileReader();
     reader.onload = (ev) => { setDraft({ ...currentDraft, stampUrl: ev.target?.result as string }); };
     reader.readAsDataURL(file);
   }
 };


 return (
   <motion.div
     initial={{ opacity: 0 }}
     animate={{ opacity: 1 }}
     exit={{ opacity: 0 }}
     className="bg-luxury-rose pb-32 px-4 sm:px-6 min-h-screen"
   >
     <div className="max-w-[1600px] mx-auto pt-16">
       <div className="flex flex-col md:flex-row justify-between items-start mb-16 px-4 gap-8">
         <div className="flex-1">
           <h2 className="text-6xl font-serif text-cream tracking-tight">
             Lưu Bút Của <span className="italic">Khánh Phương</span>
           </h2>
           <div className="font-handwriting text-3xl text-[#fdfaf7]/90 mt-6 leading-relaxed space-y-5 w-full">
             <p>Hii, cảm ơn m đã visit đường link này của t nhé hooray!</p>
             <p>Có những người t chỉ có thể gửi link online vì khoảng cách địa lí hic, và cũng có những người bạn t vừa đưa giấy vừa đưa link vì mong rằng mọi người sẽ có nhiều chỗ hơn để viết lol.</p>
             <p>Trên giấy thì t có customize tên nè, còn online thì t cũng tự tạo web cho lưu bút để có thể lưu giữ một cách đẹp nhất và lâu nhất lời nhắn của m á kaka. Dù m có là ai thì t mong là m có thể decor lưu bút của mình thật đẹp theo sở thích của mình để t nhớ tới m nhất nè, gửi những bức ảnh của m/của chúng ta 💌 cho t xem với, hay tặng t 1 bài hát đặc biệt theo bất kì nghĩa nào nhá yay.</p>
             <p>Most importantly, huhu t háo hức được đọc lưu bút của m ở trên này lắm luôn nên hãy viết tất cả những gì m muốn gửi gắm nhé 🫧</p>
             <p>Again, thx for visiting and I really really appreciate your letter🥹🥹 <br /> From tkp with love🤍</p>
           </div>
         </div>
         <div className="flex gap-4">
           {['writing', 'enveloping'].map((s, i) => (
             <div key={s} className="flex items-center gap-2">
               <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs ${step === s ? 'bg-sang-pink text-white shadow-[0_0_15px_rgba(255,148,148,0.5)]' : i < (step === 'writing' ? 0 : 1) ? 'bg-green-500 text-white' : 'bg-white/10 text-white/30'}`}>
                 {i < (step === 'writing' ? 0 : 1) ? <Check size={14} /> : i + 1}
               </div>
               <span className={`text-[10px] uppercase font-bold tracking-widest ${step === s ? 'text-white' : 'text-white/30'}`}>
                 {s === 'writing' ? 'Viết Lưu Bút' : 'Gói Phong Lưu Bút'}
               </span>
             </div>
           ))}
         </div>
       </div>


       {step === 'writing' && (
         <div className="flex flex-col items-center gap-12">
           <div className="w-full max-w-[800px] bg-white/10 backdrop-blur-md p-8 rounded-[2.5rem] border border-white/20 shadow-2xl flex flex-col md:flex-row gap-6">
             <div className="flex-1">
               <label className="text-[10px] font-bold uppercase tracking-[0.3em] text-cream/40 mb-3 block">MỜI BẠN NHẬP TÊN</label>
               <input type="text" placeholder="Tên của bạn" value={currentDraft.name} onChange={(e) => setDraft({...currentDraft, name: e.target.value})} className="w-full bg-white/5 p-4 rounded-2xl border border-white/10 text-cream font-medium text-lg focus:ring-2 ring-sang-pink/50 outline-none placeholder:text-white/20" />
             </div>
             <div className="flex-1">
               <label className="text-[10px] font-bold uppercase tracking-[0.3em] text-cream/40 mb-3 block">LINK NHẠC (YOUTUBE/SPOTIFY)</label>
               <input type="text" placeholder="Dán link bài hát kỉ niệm..." value={currentDraft.musicUrl} onChange={(e) => setDraft({...currentDraft, musicUrl: e.target.value})} className="w-full bg-white/5 p-4 rounded-2xl border border-white/10 text-cream text-xs font-medium focus:ring-2 ring-sang-pink/50 outline-none placeholder:text-white/20 h-[58px]" />
             </div>
           </div>
           <div className="w-full flex justify-center px-4">
             <div className="w-full max-w-[800px] aspect-[4/5] bg-white rounded-lg shadow-2xl relative border-8 border-white/5 overflow-hidden translate-z-0">
               <NoteCanvas draft={currentDraft} setDraft={setDraft} isPreview={true} />
             </div>
           </div>
           <div className="w-full max-w-[800px] space-y-8 pb-20">
             <div className="flex items-center gap-2 text-cream/40 mb-4 px-2 justify-center">
               <Sparkles size={16} />
               <span className="text-xs uppercase font-bold tracking-[0.2em]">Bộ công cụ thiết kế</span>
             </div>
             <DecorToolbar draft={currentDraft} setDraft={setDraft} onOpenSignature={showSignaturePad} />
             <button onClick={() => handleStepChange('enveloping')} disabled={!currentDraft.name} className="w-full py-6 bg-sang-pink text-white font-bold uppercase tracking-[0.4em] text-sm rounded-[2rem] shadow-2xl hover:shadow-sang-pink/40 hover:-translate-y-1 transition-all active:scale-95 disabled:opacity-30 disabled:translate-y-0">
               TIẾP TỤC GÓI LƯU BÚT
             </button>
           </div>
         </div>
       )}


       {step === 'enveloping' && (
         <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
           <div className="space-y-8">
             <div className="bg-white/10 backdrop-blur-md p-10 rounded-[2.5rem] border border-white/20 shadow-2xl space-y-8">
               <div>
                 <label className="text-[10px] font-bold uppercase tracking-widest text-cream/40 mb-4 block text-center">Lời nhắn ngoài phong thư</label>
                 <input type="text" placeholder="VD: Gửi lời thương yêu nhất..." value={currentDraft.envelopeMessage} onChange={(e) => setDraft({ ...currentDraft, envelopeMessage: e.target.value })} className="w-full bg-white/5 p-5 rounded-2xl border border-white/10 text-cream font-medium focus:ring-2 ring-sang-pink/50 outline-none placeholder:text-white/20 text-center text-xl italic font-handwriting" />
               </div>
               <div>
                 <label className="text-[10px] font-bold uppercase tracking-widest text-cream/40 mb-4 block">Chọn Màu Phong Lưu Bút (Tone Pastel)</label>
                 <div className="flex flex-wrap gap-3">
                   {ENVELOPE_COLORS.map(c => (
                     <button key={c.color} onClick={() => setDraft({ ...currentDraft, envelopeColor: c.color })} className={`w-12 h-12 rounded-lg border-4 transition-all hover:scale-110 flex items-center justify-center ${currentDraft.envelopeColor === c.color ? 'border-white shadow-lg' : 'border-white/10'}`} style={{ backgroundColor: c.color }}>
                       {currentDraft.envelopeColor === c.color && <Check size={16} className="text-luxury-rose" />}
                     </button>
                   ))}
                 </div>
               </div>
               <div>
                 <label className="text-[10px] font-bold uppercase tracking-widest text-cream/40 mb-4 block">Chọn Hiệu Ứng Khi Mở Lưu Bút</label>
                 <div className="flex flex-wrap gap-3">
                   {EFFECTS.map(e => (
                     <button key={e.id} onClick={() => setDraft({ ...currentDraft, envelopeEffect: e.id })} className={`w-12 h-12 rounded-lg border-2 transition-all hover:scale-110 flex items-center justify-center text-xl bg-white/5 ${currentDraft.envelopeEffect === e.id ? 'border-sang-pink bg-white/20' : 'border-white/10 text-white/40'}`}>
                       {e.icon}
                     </button>
                   ))}
                 </div>
               </div>
               <div>
                 <label className="text-[10px] font-bold uppercase tracking-widest text-cream/40 mb-4 block">Chọn Ảnh Tem Thư</label>
                 <input type="file" className="hidden" ref={fileInputRef} accept="image/*" onChange={handleStampUpload} />
                 <button onClick={() => fileInputRef.current?.click()} className="w-full py-4 bg-white/5 border border-dashed border-white/20 rounded-2xl text-cream/60 flex items-center justify-center gap-3 hover:bg-white/10 transition-all font-sans font-bold text-xs uppercase tracking-widest">
                   {currentDraft.stampUrl ? <><ImageIcon size={18} /> Đổi Ảnh Tem</> : <><Plus size={18} /> Tải Ảnh Làm Tem</>}
                 </button>
               </div>
             </div>
             <div className="flex gap-4">
               <button onClick={() => setStep('writing')} className="flex-1 py-6 bg-white/10 text-white font-bold uppercase tracking-[0.2em] text-xs rounded-full border border-white/10">Quay Lại Sửa Lưu Bút</button>
               <button onClick={() => handleStepChange('submitting')} className="flex-[2] py-6 bg-sang-pink text-white font-bold uppercase tracking-[0.4em] text-xs rounded-full shadow-[0_10px_20px_rgba(255,148,148,0.3)] animate-pulse">GỬI LƯU BÚT TẶNG KHÁNH PHƯƠNG</button>
             </div>
           </div>
           <div className="flex flex-col items-center">
             <div className="text-cream/40 mb-8 uppercase text-[10px] font-bold tracking-[0.4em]">Xem Trước Phong Bao</div>
             <div className="w-full aspect-[1.4/1] rounded-2xl shadow-2xl relative flex flex-col items-center justify-center overflow-hidden" style={{ backgroundColor: currentDraft.envelopeColor }}>
               <div className="text-luxury-rose font-handwriting text-2xl space-y-3 text-center px-8 z-10">
                 <p className="opacity-40 text-[9px] uppercase tracking-widest font-sans font-bold">To: Khánh Phương</p>
                 <p className="border-b border-luxury-rose/10 pb-2 italic">{currentDraft.envelopeMessage || 'Gửi lời thương yêu nhất'}</p>
                 <p className="opacity-40 text-[9px] uppercase tracking-widest font-sans font-bold">From: {currentDraft.name}</p>
               </div>
               <div className="absolute top-6 right-6 w-16 h-20 bg-white p-1 shadow-xl transform rotate-6 border border-neutral-200">
                 {currentDraft.stampUrl ? <img src={currentDraft.stampUrl} className="w-full h-full object-cover" /> : <div className="w-full h-full bg-luxury-rose/5 flex items-center justify-center text-luxury-rose/20"><Heart size={20} /></div>}
                 <div className="absolute -top-1 -left-1 w-full h-full border border-dashed border-luxury-rose/20 pointer-events-none" />
               </div>
               <div className="absolute bottom-6 left-6">
                 <div className="text-[20px]">{EFFECTS.find(e => e.id === currentDraft.envelopeEffect)?.icon || '✨'}</div>
               </div>
             </div>
           </div>
         </div>
       )}
     </div>
   </motion.div>
 );
}





