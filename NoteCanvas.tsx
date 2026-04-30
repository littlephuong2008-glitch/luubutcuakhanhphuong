import { useState, useRef, useEffect } from "react";
import {
Trash2,
RotateCcw,
AlignLeft,
AlignCenter,
AlignRight,
Type,
Music,
} from "lucide-react";
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import interact from "interactjs";




function cn(...inputs: ClassValue[]) {
return twMerge(clsx(inputs));
}




const FONTS = [
{ name: "Phóng khoáng", class: "font-handwriting" },
{ name: "Trang trọng", class: "font-serif" },
{ name: "Hiện đại", class: "font-sans" },
{ name: "Tinh nghịch", class: "font-kalam" },
{ name: "Bút máy", class: "font-patrick" },
{ name: "Dễ thương", class: "font-caveat" },
];




interface Props {
draft: any;
setDraft?: (d: any) => void;
isPreview: boolean;
}




export default function NoteCanvas({ draft, setDraft, isPreview }: Props) {
const containerRef = useRef<HTMLDivElement>(null);
const [selectedId, setSelectedId] = useState<string | null>(null);




const photos = draft?.photos || [];
const stickers = draft?.stickers || [];
const signatures = draft?.signatures || [];
const texts = draft?.texts || [];
const mainMessage = typeof draft?.message === "string" ? draft.message : "";




// Hàm xóa item
const removeItem = (id: string, type: string) => {
  if (!setDraft || !isPreview) return;
  const updated = { ...draft };
  if (type === "photo")
    updated.photos = photos.filter((p: any) => p.id !== id);
  if (type === "sticker")
    updated.stickers = stickers.filter((s: any) => s.id !== id);
  if (type === "text") updated.texts = texts.filter((t: any) => t.id !== id);
  setDraft(updated);
  setSelectedId(null);
};




// Hàm xoay ảnh
const handleRotate = (id: string) => {
  if (!setDraft || !isPreview) return;
  const updated = {
    ...draft,
    photos: photos.map((p: any) =>
      p.id === id ? { ...p, rotation: (p.rotation + 15) % 360 } : p
    ),
  };
  setDraft(updated);
};




// Hàm thay đổi kích thước chung
const handleResize = (id: string, size: number, type: string) => {
  if (!setDraft || !isPreview) return;
  const updated = { ...draft };
  if (type === "photo")
    updated.photos = photos.map((p: any) =>
      p.id === id ? { ...p, size } : p
    );
  if (type === "sticker")
    updated.stickers = stickers.map((s: any) =>
      s.id === id ? { ...s, size } : s
    );
  if (type === "text")
    updated.texts = texts.map((t: any) => (t.id === id ? { ...t, size } : t));
  setDraft(updated);
};




// Kéo thả Items
useEffect(() => {
  if (!isPreview || !containerRef.current) return;
  const draggable = interact(".draggable-item").draggable({
    inertia: true,
    modifiers: [
      interact.modifiers.restrictRect({
        restriction: "parent",
        endOnly: false,
      }),
    ],
    autoScroll: true,
    listeners: {
      move(event) {
        const target = event.target;
        const x = (parseFloat(target.getAttribute("data-x")) || 0) + event.dx;
        const y = (parseFloat(target.getAttribute("data-y")) || 0) + event.dy;
        target.style.transform = `translate(${x}px, ${y}px)`;
        target.setAttribute("data-x", x);
        target.setAttribute("data-y", y);
      },
      end(event) {
        const target = event.target;
        const id = target.getAttribute("data-id");
        const type = target.getAttribute("data-type");
        const rect = containerRef.current!.getBoundingClientRect();
        const targetRect = target.getBoundingClientRect();
        const finalCenterX =
          ((targetRect.left + targetRect.width / 2 - rect.left) /
            rect.width) *
          100;
        const finalCenterY =
          ((targetRect.top + targetRect.height / 2 - rect.top) /
            rect.height) *
          100;




        if (setDraft) {
          const updated = { ...draft };
          const clampedX = Math.max(1, Math.min(99, finalCenterX));
          const clampedY = Math.max(1, Math.min(99, finalCenterY));




          if (type === "photo")
            updated.photos = (draft.photos || []).map((p: any) =>
              p.id === id ? { ...p, x: clampedX, y: clampedY } : p
            );
          if (type === "sticker")
            updated.stickers = (draft.stickers || []).map((s: any) =>
              s.id === id ? { ...s, x: clampedX, y: clampedY } : s
            );
          if (type === "text")
            updated.texts = (draft.texts || []).map((t: any) =>
              t.id === id ? { ...t, x: clampedX, y: clampedY } : t
            );
          setDraft(updated);
        }
        target.style.transform = "";
        target.setAttribute("data-x", 0);
        target.setAttribute("data-y", 0);
      },
    },
  });
  return () => draggable.unset();
}, [isPreview, draft, setDraft]);




return (
  <div
    ref={containerRef}
    className={cn(
      "w-full rounded-sm relative shadow-inner select-none aspect-[4/5] overflow-hidden bg-white",
      isPreview ? "h-full" : "w-full mx-auto"
    )}
    style={{ backgroundColor: draft?.bgColor || "#ffffff" }}
    onClick={() => setSelectedId(null)}
  >
    <div className="absolute inset-0 opacity-[0.03] pointer-events-none notebook-grid" />




    {/* HIỂN THỊ TIN NHẮN TỪ ADMIN - KHÔNG CHẶN CLICK */}
    {mainMessage && (
      <div className="absolute inset-0 flex items-center justify-center p-10 pointer-events-none z-0">
        <p
          className={cn(
            "text-center whitespace-pre-wrap text-2xl text-[#4a3735] opacity-25",
            draft?.fontFamily || "font-handwriting"
          )}
        >
          {mainMessage}
        </p>
      </div>
    )}




    {/* TEXT BLOCKS */}
    {texts.map((textItem: any) => (
      <div
        key={textItem.id}
        data-id={textItem.id}
        data-type="text"
        className={cn(
          "absolute p-4 max-w-[85%] min-w-[50px] transition-shadow origin-center touch-none",
          isPreview && "draggable-item cursor-move",
          // Viền khi chọn: Dùng màu hồng đất nhạt
          selectedId === textItem.id
            ? "z-[100] bg-white/70 backdrop-blur-md ring-2 ring-[#a85f6e]/30 rounded-xl shadow-2xl"
            : "z-20"
        )}
        style={{
          left: `${textItem.x}%`,
          top: `${textItem.y}%`,
          translate: "-50% -50%",
          color: textItem.color || "#4a3735",
        }}
        onClick={(e) => {
          e.stopPropagation();
          isPreview && setSelectedId(textItem.id);
        }}
      >
        <div
          className={cn(
            "leading-relaxed whitespace-pre-wrap outline-none",
            textItem.fontFamily,
            textItem.isBold && "font-bold",
            textItem.isItalic && "italic",
            textItem.align === "right"
              ? "text-right"
              : textItem.align === "left"
              ? "text-left"
              : "text-center"
          )}
          style={{ fontSize: textItem.size }}
        >
          {textItem.text || (isPreview ? "Chạm để viết..." : "")}
        </div>




        {/* THANH CÔNG CỤ VINTAGE - CẬP NHẬT MÀU HỒNG ĐẤT MỚI */}
        {isPreview && selectedId === textItem.id && (
          <div
            className="absolute top-full left-1/2 -translate-x-1/2 mt-6 flex flex-col gap-3 bg-[#fffaf9] p-5 rounded-[2rem] shadow-[0_20px_50px_rgba(74,55,53,0.2)] border border-[#f3e8e6] z-[110] min-w-[320px]"
            onClick={(e) => e.stopPropagation()}
          >
            <textarea
              value={textItem.text}
              onChange={(e) => {
                const newTexts = texts.map((t: any) =>
                  t.id === textItem.id ? { ...t, text: e.target.value } : t
                );
                setDraft?.({ ...draft, texts: newTexts });
              }}
              autoFocus
              className="w-full p-4 text-sm border-none bg-[#fdf2f0] text-[#4a3735] rounded-2xl outline-none resize-none h-24 placeholder-[#a69290]"
            />
            <div className="flex justify-between items-center gap-2">
              {/* Nút căn lề - Dùng màu hồng đất `#a85f6e` khi active */}
              <div className="flex gap-1 bg-[#f8efed] p-1 rounded-xl">
                <button
                  onClick={() =>
                    setDraft?.({
                      ...draft,
                      texts: texts.map((t: any) =>
                        t.id === textItem.id ? { ...t, align: "left" } : t
                      ),
                    })
                  }
                  className={cn(
                    "w-8 h-8 rounded-lg flex items-center justify-center transition-all",
                    textItem.align === "left"
                      ? "bg-white shadow-sm text-[#a85f6e]"
                      : "text-[#a69290]"
                  )}
                >
                  <AlignLeft size={16} />
                </button>
                <button
                  onClick={() =>
                    setDraft?.({
                      ...draft,
                      texts: texts.map((t: any) =>
                        t.id === textItem.id ? { ...t, align: "center" } : t
                      ),
                    })
                  }
                  className={cn(
                    "w-8 h-8 rounded-lg flex items-center justify-center transition-all",
                    !textItem.align || textItem.align === "center"
                      ? "bg-white shadow-sm text-[#a85f6e]"
                      : "text-[#a69290]"
                  )}
                >
                  <AlignCenter size={16} />
                </button>
                <button
                  onClick={() =>
                    setDraft?.({
                      ...draft,
                      texts: texts.map((t: any) =>
                        t.id === textItem.id ? { ...t, align: "right" } : t
                      ),
                    })
                  }
                  className={cn(
                    "w-8 h-8 rounded-lg flex items-center justify-center transition-all",
                    textItem.align === "right"
                      ? "bg-white shadow-sm text-[#a85f6e]"
                      : "text-[#a69290]"
                  )}
                >
                  <AlignRight size={16} />
                </button>
              </div>
              {/* Nút Bold/Italic - Dùng màu hồng đất `#a85f6e` khi active */}
              <div className="flex gap-1 bg-[#f8efed] p-1 rounded-xl">
                <button
                  onClick={() =>
                    setDraft?.({
                      ...draft,
                      texts: texts.map((t: any) =>
                        t.id === textItem.id ? { ...t, isBold: !t.isBold } : t
                      ),
                    })
                  }
                  className={cn(
                    "w-8 h-8 rounded-lg font-bold transition-all",
                    textItem.isBold
                      ? "bg-white text-[#a85f6e] shadow-sm"
                      : "text-[#a69290]"
                  )}
                >
                  B
                </button>
                <button
                  onClick={() =>
                    setDraft?.({
                      ...draft,
                      texts: texts.map((t: any) =>
                        t.id === textItem.id
                          ? { ...t, isItalic: !t.isItalic }
                          : t
                      ),
                    })
                  }
                  className={cn(
                    "w-8 h-8 rounded-lg italic transition-all",
                    textItem.isItalic
                      ? "bg-white text-[#a85f6e] shadow-sm"
                      : "text-[#a69290]"
                  )}
                >
                  I
                </button>
              </div>
              <button
                onClick={() => removeItem(textItem.id, "text")}
                className="w-8 h-8 rounded-lg bg-[#fff1f0] text-[#e57373] flex items-center justify-center transition-all hover:bg-[#ffe4e1]"
              >
                <Trash2 size={16} />
              </button>
            </div>
            {/* Slider Size - Thanh kéo màu hồng đất `#a85f6e` */}
            <div className="flex items-center gap-3 bg-[#f8efed] p-2 px-4 rounded-xl">
              <Type size={14} className="text-[#a69290]" />
              <input
                type="range"
                min="14"
                max="80"
                value={textItem.size}
                onChange={(e) =>
                  handleResize(textItem.id, parseInt(e.target.value), "text")
                }
                className="flex-1 h-1 accent-[#a85f6e] appearance-none bg-[#e8d5d2] rounded-lg"
              />
            </div>
            {/* Nút Font chữ - Nút active màu hồng đất `#a85f6e` */}
            <div className="flex flex-wrap gap-1.5 mt-1">
              {FONTS.map((f) => (
                <button
                  key={f.class}
                  onClick={() =>
                    setDraft?.({
                      ...draft,
                      texts: texts.map((t: any) =>
                        t.id === textItem.id
                          ? { ...t, fontFamily: f.class }
                          : t
                      ),
                    })
                  }
                  className={cn(
                    "px-3 py-1.5 rounded-full text-[11px] border transition-all",
                    textItem.fontFamily === f.class
                      ? "bg-[#a85f6e] text-white border-[#a85f6e]"
                      : "bg-white text-[#8c7674] border-[#f3e8e6] hover:border-[#a85f6e]",
                    f.class
                  )}
                >
                  {f.name}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    ))}




    {/* PHOTOS */}
    {photos.map((p: any) => (
      <div
        key={p.id}
        data-id={p.id}
        data-type="photo"
        className={cn(
          "absolute select-none origin-center touch-none",
          isPreview && "draggable-item cursor-move",
          selectedId === p.id ? "z-50" : "z-30"
        )}
        style={{
          left: `${p.x}%`,
          top: `${p.y}%`,
          translate: "-50% -50%",
          rotate: `${p.rotation}deg`,
          width: p.size,
        }}
        onClick={(e) => {
          e.stopPropagation();
          isPreview && setSelectedId(p.id);
        }}
      >
        <div
          className={cn(
            "relative shadow-xl bg-white p-2",
            p.frame === "polaroid" && "pb-10"
          )}
        >
          <img src={p.src} className="w-full h-auto block" />
          {isPreview && selectedId === p.id && (
            <div className="absolute -bottom-14 left-1/2 -translate-x-1/2 flex items-center gap-3 bg-white px-4 py-2 rounded-full shadow-2xl border z-[100]">
              <button
                onClick={() => removeItem(p.id, "photo")}
                className="p-2 bg-red-500 text-white rounded-full"
              >
                <Trash2 size={14} />
              </button>
              <button
                onClick={() => handleRotate(p.id)}
                className="p-2 bg-gray-800 text-white rounded-full"
              >
                <RotateCcw size={14} />
              </button>
              {/* Slider ảnh cũng dùng màu hồng đất `#a85f6e` */}
              <input
                type="range"
                min="100"
                max="600"
                value={p.size}
                onChange={(e) =>
                  handleResize(p.id, parseInt(e.target.value), "photo")
                }
                className="w-24 h-1.5 accent-[#a85f6e]"
              />
            </div>
          )}
        </div>
      </div>
    ))}




    {/* STICKERS */}
    {stickers.map((s: any) => (
      <div
        key={s.id}
        data-id={s.id}
        data-type="sticker"
        className={cn(
          "absolute select-none origin-center touch-none",
          isPreview && "draggable-item",
          selectedId === s.id ? "z-50" : "z-40"
        )}
        style={{
          left: `${s.x}%`,
          top: `${s.y}%`,
          translate: "-50% -50%",
          fontSize: s.size,
        }}
        onClick={(e) => {
          e.stopPropagation();
          isPreview && setSelectedId(s.id);
        }}
      >
        <div className="relative">
          {s.src}
          {isPreview && selectedId === s.id && (
            <div className="absolute -top-10 left-1/2 -translate-x-1/2 flex items-center gap-2 bg-white p-2 rounded-full shadow-xl border z-[100]">
              <button
                onClick={() => removeItem(s.id, "sticker")}
                className="p-1 bg-red-500 text-white rounded-full"
              >
                <Trash2 size={10} />
              </button>
              {/* Slider sticker dùng màu hồng đất `#a85f6e` */}
              <input
                type="range"
                min="20"
                max="150"
                value={s.size}
                onChange={(e) =>
                  handleResize(s.id, parseInt(e.target.value), "sticker")
                }
                className="w-16 h-1 accent-[#a85f6e]"
              />
            </div>
          )}
        </div>
      </div>
    ))}




    {/* CHỮ KÝ */}
    <div
      className="absolute z-10 flex flex-col items-center"
      style={{ bottom: "8%", right: "8%" }}
    >
      <p className="font-handwriting text-xl text-[#4a3735] font-bold italic tracking-widest bg-white/40 px-4 py-1 rounded-full border border-[#f3e8e6] shadow-sm">
        — {draft?.name || "Người thương"}
      </p>
      {signatures.length > 0 && (
        <div className="absolute top-0 w-full h-full flex items-center justify-center -translate-y-12 pointer-events-none">
          <img
            src={signatures[signatures.length - 1].data}
            className="w-80 h-auto opacity-90 mix-blend-multiply scale-[1.5]"
            alt="sig"
          />
        </div>
      )}
    </div>
  </div>
);
}











