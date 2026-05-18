import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Copy, Check, X } from "lucide-react";
import type { Macro } from "@/data/macros";

interface MacroCardProps {
  macro: Macro;
  index: number;
  onUpdate?: (id: string, trigger: string, message: string) => void;
}

const categoryIcons: Record<string, string> = {
  "Deposit": "💰",
  "Withdraw": "💸",
  "Bonus & Event": "🎁",
  "Akun & Data": "👤",
  "Riwayat": "📋",
  "Fair Play": "⚖️",
  "Teknis": "🔧",
  "Togel & Betting": "🎯",
  "Umum": "📌",
};

export default function MacroCard({ macro, index, onUpdate }: MacroCardProps) {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [editTrigger, setEditTrigger] = useState(macro.trigger);
  const [editMessage, setEditMessage] = useState(macro.message);
  const [editingField, setEditingField] = useState<"trigger" | "message" | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    setEditTrigger(macro.trigger);
    setEditMessage(macro.message);
  }, [macro.trigger, macro.message]);

  const handleCopy = (e: React.MouseEvent) => {
    e.stopPropagation();
    navigator.clipboard.writeText(editMessage);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  const commit = (trigger: string, message: string) => {
    if (trigger !== macro.trigger || message !== macro.message) {
      onUpdate?.(macro.id, trigger, message);
    }
  };

  return (
    <>
      {/* Card thumbnail */}
      <motion.div
        layoutId={`macro-card-${macro.id}`}
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: index * 0.02, duration: 0.35 }}
        className="group relative rounded-2xl p-5 cursor-pointer transition-all duration-300 hover:-translate-y-1 overflow-hidden"
        style={{
          background: "linear-gradient(145deg, hsl(215 30% 11%), hsl(215 30% 8%))",
          border: "1px solid hsl(200 40% 20%)",
          boxShadow: "0 4px 20px hsl(200 95% 62% / 0.05)",
        }}
        onClick={() => setOpen(true)}
        whileHover={{
          boxShadow: "0 8px 32px hsl(200 95% 62% / 0.18), inset 0 1px 0 hsl(200 70% 50% / 0.2)",
          borderColor: "hsl(200 70% 45%)",
        }}
      >
        <div className="absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-transparent via-primary/50 to-transparent" />

        <div className="flex flex-col items-center text-center mb-4 gap-2">
          <span className="text-xl">{categoryIcons[macro.category] || "📌"}</span>
          <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-primary/80">
            {macro.category}
          </span>
          {editTrigger !== "-" && (
            <code className="px-3 py-1 rounded-lg font-mono text-xs font-bold border"
              style={{
                background: "linear-gradient(135deg, hsl(200 95% 62% / 0.15), hsl(200 95% 62% / 0.06))",
                borderColor: "hsl(200 70% 40%)",
                color: "hsl(195 100% 75%)",
              }}
            >
              {editTrigger}
            </code>
          )}
        </div>

        <p className="text-sm text-secondary-foreground/75 leading-relaxed line-clamp-3 text-center">
          {editMessage}
        </p>

        <div className="absolute bottom-0 left-0 right-0 h-10 pointer-events-none"
          style={{ background: "linear-gradient(to top, hsl(215 30% 9%), transparent)" }}
        />
      </motion.div>

      {/* Expanded overlay */}
      <AnimatePresence>
        {open && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="fixed inset-0 bg-background/85 backdrop-blur-md z-50"
              onClick={() => { setEditingField(null); setOpen(false); }}
            />

            <div className="fixed inset-0 z-50 flex items-center justify-center p-4"
              onClick={() => { setEditingField(null); setOpen(false); }}
            >
              <motion.div
                layoutId={`macro-card-${macro.id}`}
                className="w-full max-w-lg max-h-[85vh] flex flex-col rounded-3xl p-6 sm:p-8 shadow-2xl"
                style={{
                  background: "linear-gradient(160deg, hsl(215 30% 12%), hsl(215 30% 8%))",
                  border: "1px solid hsl(200 50% 25%)",
                  boxShadow: "0 25px 80px hsl(200 95% 62% / 0.15), 0 0 0 1px hsl(200 40% 18%)",
                }}
                onClick={(e) => e.stopPropagation()}
              >
                <div className="flex items-start justify-between gap-3 mb-5">
                  <div className="flex items-center gap-3 flex-1">
                    <span className="text-2xl">{categoryIcons[macro.category] || "📌"}</span>
                    <div className="flex-1">
                      <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-primary/80 mb-1.5">{macro.category}</p>
                      {editingField === "trigger" ? (
                        <input
                          autoFocus
                          value={editTrigger}
                          onChange={(e) => setEditTrigger(e.target.value)}
                          onBlur={() => { commit(editTrigger, editMessage); setEditingField(null); }}
                          onKeyDown={(e) => { if (e.key === "Enter") { e.currentTarget.blur(); } }}
                          className="px-3 py-1.5 rounded-lg font-mono text-sm font-bold bg-card border border-primary/30 text-primary focus:outline-none focus:ring-2 focus:ring-primary/40 w-40"
                        />
                      ) : (
                        <code
                          onClick={(e) => { e.stopPropagation(); setEditingField("trigger"); }}
                          className="inline-block px-3 py-1 rounded-lg font-mono text-sm font-bold border cursor-text hover:border-primary/60 transition-colors"
                          style={{
                            background: "linear-gradient(135deg, hsl(200 95% 62% / 0.15), hsl(200 95% 62% / 0.07))",
                            borderColor: "hsl(200 70% 40%)",
                            color: "hsl(195 100% 75%)",
                          }}
                          title="Klik untuk edit"
                        >
                          {editTrigger || "-"}
                        </code>
                      )}
                    </div>
                  </div>
                  <button
                    onClick={() => { setEditingField(null); setOpen(false); }}
                    className="p-2 rounded-xl bg-secondary/50 text-muted-foreground hover:text-foreground hover:bg-secondary transition-all shrink-0"
                  >
                    <X size={18} />
                  </button>
                </div>

                <div className="h-px mb-5" style={{ background: "linear-gradient(to right, transparent, hsl(200 70% 35%), transparent)" }} />

                <div className="flex-1 overflow-y-auto mb-6 pr-1">
                  {editingField === "message" ? (
                    <textarea
                      ref={textareaRef}
                      autoFocus
                      value={editMessage}
                      onChange={(e) => setEditMessage(e.target.value)}
                      onBlur={() => { commit(editTrigger, editMessage); setEditingField(null); }}
                      className="w-full min-h-[260px] p-4 rounded-xl bg-card border border-primary/30 text-sm text-secondary-foreground leading-[1.8] focus:outline-none focus:ring-2 focus:ring-primary/40 resize-y"
                    />
                  ) : (
                    <p
                      onClick={(e) => { e.stopPropagation(); setEditingField("message"); }}
                      className="text-sm sm:text-base text-secondary-foreground leading-[1.8] whitespace-pre-wrap cursor-text rounded-xl p-3 -m-3 hover:bg-primary/5 transition-colors"
                      title="Klik untuk edit"
                    >
                      {editMessage}
                    </p>
                  )}
                </div>

                <div className="flex gap-3">
                  <button
                    onClick={handleCopy}
                    className={`flex-1 flex items-center justify-center gap-2.5 px-4 py-3.5 rounded-2xl text-sm font-bold transition-all duration-300 ${
                      copied
                        ? "bg-emerald-500/15 text-emerald-400 border border-emerald-500/20"
                        : ""
                    }`}
                    style={!copied ? {
                      background: "linear-gradient(135deg, hsl(200 95% 55%), hsl(195 100% 70%), hsl(210 90% 50%))",
                      color: "hsl(215 35% 7%)",
                    } : undefined}
                  >
                    {copied ? <Check size={18} /> : <Copy size={18} />}
                    {copied ? "Tersalin!" : "Salin Pesan"}
                  </button>
                </div>
              </motion.div>
            </div>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
