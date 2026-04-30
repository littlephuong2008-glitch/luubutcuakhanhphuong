import { useState, useEffect } from "react";
import { X } from "lucide-react";
import NoteCanvas from "./NoteCanvas";
import { rtdb } from "./firebase";
import { ref, onValue } from "firebase/database";

// ─── Modal xem full lời nhắn ───────────────────────────────────────────────
function LetterModal({
  draft,
  onClose,
}: {
  draft: any;
  onClose: () => void;
}) {
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 flex items-center justify-center p-4 md:p-10"
      style={{ backgroundColor: "rgba(0,0,0,0.80)", zIndex: 9999 }}
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-lg"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Nút đóng */}
        <button
          onClick={onClose}
          className="absolute -top-10 right-0 flex items-center gap-1 text-white/60 hover:text-white text-[11px] uppercase tracking-widest transition-all"
        >
          <X size={14} />
          Đóng (ESC)
        </button>

        {/* Meta info */}
        <div className="flex justify-between text-[10px] text-white/40 mb-2 px-1 uppercase tracking-widest">
          <span>{draft.timestamp}</span>
          <span>Lưu bút từ {draft.name}</span>
        </div>

        {/* Canvas render đúng kích thước */}
        <div
          className="w-full rounded-2xl overflow-hidden shadow-2xl"
          style={{ aspectRatio: "4/5" }}
        >
          <NoteCanvas draft={draft} isPreview={false} />
        </div>
      </div>
    </div>
  );
}

// ─── Card phong bao ────────────────────────────────────────────────────────
function AdminLetterCard({
  draft,
  onOpen,
}: {
  draft: any;
  onOpen: (draft: any) => void;
  key?: any;
}) {
  return (
    <div className="relative w-full max-w-[400px] mx-auto mb-10">
      {/* Timestamp + tên */}
      <div className="flex justify-between text-[10px] text-white/30 mb-2 px-2 uppercase tracking-widest">
        <span>{draft.timestamp || "—"}</span>
        <span>Từ: {draft.name || "Ẩn danh"}</span>
      </div>

      {/* Phong bao */}
      <div
        onClick={() => onOpen(draft)}
        className="w-full rounded-2xl shadow-2xl flex flex-col items-center justify-center cursor-pointer transition-all duration-300 hover:-translate-y-2 border border-white/10 overflow-hidden relative"
        style={{ backgroundColor: "#e2f3e9", aspectRatio: "1.4 / 1" }}
      >
        {/* Tem thư */}
        <div className="absolute top-6 right-8 w-16 h-20 bg-white shadow-md border-2 border-dashed border-[#a85f6e]/20 flex items-center justify-center rotate-6">
          <span style={{ fontSize: 20 }}>❤️</span>
        </div>

        {/* Nội dung phong bao */}
        <div className="text-center space-y-2">
          <p className="text-[#a85f6e]/60 text-[10px] font-bold tracking-[0.3em] uppercase">
            To: Khánh Phương
          </p>
          <h3
            className="text-[#a85f6e] font-handwriting py-2 border-y border-[#a85f6e]/20 italic"
            style={{ fontSize: 36 }}
          >
            {draft.name}
          </h3>
          <p className="text-[#a85f6e]/60 text-[10px] font-bold tracking-[0.3em] uppercase">
            From: {draft.name}
          </p>
        </div>

        <p className="absolute bottom-6 text-[#a85f6e]/40 text-[9px] uppercase tracking-[0.4em] animate-pulse">
          Bấm để mở lưu bút
        </p>
      </div>
    </div>
  );
}

// ─── Trang Admin chính ─────────────────────────────────────────────────────
export default function Admin() {
  const [letters, setLetters] = useState<any[]>([]);
  const [selectedLetter, setSelectedLetter] = useState<any | null>(null);

  // Load từ Firebase
  useEffect(() => {
    const notesRef = ref(rtdb, "notes");
    const unsub = onValue(notesRef, (snapshot) => {
      const data = snapshot.val();
      if (data) {
        const parsed = Object.entries(data).map(([id, val]: any) => ({
          id,
          ...val,
        }));
        setLetters(parsed.reverse()); // mới nhất lên đầu
      } else {
        setLetters([]);
      }
    });
    return () => unsub();
  }, []);

  return (
    <div
      className="min-h-screen p-8 md:p-16 flex flex-col items-center"
      style={{ backgroundColor: "#a85f6e" }}
    >
      <h1 className="text-white font-handwriting text-5xl mb-16 opacity-90">
        Hộp thư của Admin
      </h1>

      {letters.length === 0 ? (
        <p className="text-white/40 text-sm uppercase tracking-widest">
          Chưa có lời nhắn nào...
        </p>
      ) : (
        <div className="w-full max-w-7xl grid grid-cols-1 md:grid-cols-2 gap-16">
          {letters.map((letter) => (
            <AdminLetterCard
              key={letter.id}
              draft={letter}
              onOpen={setSelectedLetter}
            />
          ))}
        </div>
      )}

      {/* Modal */}
      {selectedLetter && (
        <LetterModal
          draft={selectedLetter}
          onClose={() => setSelectedLetter(null)}
        />
      )}
    </div>
  );
}