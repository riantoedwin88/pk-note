import { useState, useMemo, useEffect } from "react";
import { Link } from "react-router-dom";
import { Search, Zap, Filter, Sparkles, Plus, X, Save, Wifi, LogOut, Shield } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { macros as initialMacros, categories, type Macro } from "@/data/macros";
import MacroCard from "@/components/MacroCard";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";

type Row = {
  id: string;
  trigger: string;
  message: string;
  category: string;
  sort_order: number;
};

const rowToMacro = (r: Row): Macro => ({
  id: r.id,
  trigger: r.trigger,
  message: r.message,
  category: r.category,
});

const Index = () => {
  const { role, signOut, user } = useAuth();
  const [search, setSearch] = useState("");
  const [activeCategory, setActiveCategory] = useState<string | null>(null);
  const [allMacros, setAllMacros] = useState<Macro[]>([]);
  const [loading, setLoading] = useState(true);
  const [live, setLive] = useState(false);
  const [showAdd, setShowAdd] = useState(false);
  const [newTrigger, setNewTrigger] = useState("");
  const [newMessage, setNewMessage] = useState("");
  const [newCategory, setNewCategory] = useState("Umum");

  // Initial load + seed if empty
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const { data, error } = await supabase
        .from("macros")
        .select("*")
        .order("sort_order", { ascending: true });
      if (cancelled) return;
      if (error) {
        console.error(error);
        setLoading(false);
        return;
      }
      if (!data || data.length === 0) {
        // Seed from local defaults
        const payload = initialMacros.map((m, i) => ({
          trigger: m.trigger,
          message: m.message,
          category: m.category,
          sort_order: i,
        }));
        const { data: inserted, error: insErr } = await supabase
          .from("macros")
          .insert(payload)
          .select("*");
        if (insErr) console.error(insErr);
        setAllMacros((inserted ?? []).map(rowToMacro));
      } else {
        setAllMacros((data as Row[]).map(rowToMacro));
      }
      setLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  // Realtime subscription
  useEffect(() => {
    const channel = supabase
      .channel("macros-realtime")
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "macros" },
        (payload) => {
          const r = payload.new as Row;
          setAllMacros((prev) =>
            prev.some((m) => m.id === r.id) ? prev : [rowToMacro(r), ...prev]
          );
        }
      )
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "macros" },
        (payload) => {
          const r = payload.new as Row;
          setAllMacros((prev) =>
            prev.map((m) => (m.id === r.id ? rowToMacro(r) : m))
          );
        }
      )
      .on(
        "postgres_changes",
        { event: "DELETE", schema: "public", table: "macros" },
        (payload) => {
          const oldId = (payload.old as { id: string }).id;
          setAllMacros((prev) => prev.filter((m) => m.id !== oldId));
        }
      )
      .subscribe((status) => {
        setLive(status === "SUBSCRIBED");
      });
    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const filtered = useMemo(() => {
    return allMacros.filter((m) => {
      const matchSearch =
        !search ||
        m.message.toLowerCase().includes(search.toLowerCase()) ||
        m.trigger.toLowerCase().includes(search.toLowerCase());
      const matchCat = !activeCategory || m.category === activeCategory;
      return matchSearch && matchCat;
    });
  }, [search, activeCategory, allMacros]);

  const stats = useMemo(() => {
    const cats: Record<string, number> = {};
    allMacros.forEach((m) => {
      cats[m.category] = (cats[m.category] || 0) + 1;
    });
    return cats;
  }, [allMacros]);

  const handleUpdate = async (id: string, trigger: string, message: string) => {
    // Optimistic
    setAllMacros((prev) =>
      prev.map((m) => (m.id === id ? { ...m, trigger, message } : m))
    );
    const { error } = await supabase
      .from("macros")
      .update({ trigger, message })
      .eq("id", id);
    if (error) console.error(error);
  };

  const handleAdd = async () => {
    if (!newMessage.trim()) return;
    const minOrder = allMacros.length
      ? Math.min(...allMacros.map((_, i) => i)) - 1
      : 0;
    const { data, error } = await supabase
      .from("macros")
      .insert({
        trigger: newTrigger || "-",
        message: newMessage,
        category: newCategory,
        sort_order: minOrder - 1,
      })
      .select("*")
      .single();
    if (error) {
      console.error(error);
      return;
    }
    if (data) {
      setAllMacros((prev) =>
        prev.some((m) => m.id === data.id)
          ? prev
          : [rowToMacro(data as Row), ...prev]
      );
    }
    setNewTrigger("");
    setNewMessage("");
    setNewCategory("Umum");
    setShowAdd(false);
  };

  return (
    <div className="min-h-screen bg-background relative overflow-hidden">
      {/* Background ambient glow */}
      <div className="fixed top-0 left-1/2 -translate-x-1/2 w-[800px] h-[400px] bg-primary/5 rounded-full blur-[120px] pointer-events-none" />
      <div className="fixed bottom-0 right-0 w-[500px] h-[300px] bg-primary/3 rounded-full blur-[100px] pointer-events-none" />

      {/* Header */}
      <header className="border-b border-primary/10 sticky top-0 z-40 bg-background/60 backdrop-blur-2xl">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <motion.div
                initial={{ rotate: -10, scale: 0.8 }}
                animate={{ rotate: 0, scale: 1 }}
                transition={{ type: "spring", stiffness: 200 }}
                className="w-12 h-12 rounded-2xl gold-gradient flex items-center justify-center gold-glow shadow-lg shadow-primary/20"
              >
                <Zap size={22} className="text-primary-foreground" />
              </motion.div>
              <div>
                <motion.h1
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  className="text-2xl sm:text-3xl font-extrabold tracking-tight font-display gold-text"
                >
                  ALL PK LIST BY WINZ
                </motion.h1>
                <p className="text-xs text-muted-foreground mt-0.5 flex items-center gap-1.5">
                  <Sparkles size={12} className="text-primary/60" />
                  Premium Customer Service Templates
                  <span
                    className={`ml-2 inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold ${
                      live
                        ? "bg-emerald-500/15 text-emerald-400 border border-emerald-500/30"
                        : "bg-muted/30 text-muted-foreground border border-muted/40"
                    }`}
                    title={live ? "Tersinkron realtime" : "Menyambungkan..."}
                  >
                    <Wifi size={10} />
                    {live ? "LIVE" : "..."}
                  </span>
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <button
                onClick={() => setShowAdd(true)}
                className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold transition-all hover:scale-105 active:scale-95 gold-gradient text-primary-foreground shadow-md shadow-primary/20"
              >
                <Plus size={16} />
                <span className="hidden sm:inline">Tambah Note</span>
              </button>
              {role === "admin" && (
                <Link
                  to="/admin"
                  title="Admin panel"
                  className="hidden sm:flex items-center gap-2 px-3 py-2.5 rounded-xl text-xs font-bold font-royal bg-card border border-primary/30 text-primary hover:bg-primary/10 transition-all"
                >
                  <Shield size={14} />
                  ADMIN
                </Link>
              )}
              <button
                onClick={signOut}
                title={user?.email ?? "Logout"}
                className="p-2.5 rounded-xl bg-card border border-border text-muted-foreground hover:text-foreground hover:border-primary/30 transition-all"
              >
                <LogOut size={16} />
              </button>
            </div>
          </div>
        </div>
      </header>


      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-6 relative z-10">
        {/* Search */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="mb-6 space-y-4"
        >
          <div className="relative group">
            <Search
              size={18}
              className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground group-focus-within:text-primary transition-colors"
            />
            <input
              type="text"
              placeholder="Cari macro berdasarkan trigger atau isi pesan..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-11 pr-4 py-3.5 rounded-2xl bg-card/80 border border-primary/10 text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary/30 focus:bg-card transition-all text-sm backdrop-blur-sm"
            />
          </div>

          {/* Filter chips */}
          <div className="flex items-center gap-2 flex-wrap">
            <Filter size={14} className="text-muted-foreground shrink-0" />
            <button
              onClick={() => setActiveCategory(null)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all duration-200 ${
                !activeCategory
                  ? "gold-gradient text-primary-foreground shadow-md shadow-primary/20"
                  : "bg-card border border-primary/10 text-secondary-foreground hover:border-primary/30 hover:text-foreground"
              }`}
            >
              Semua ({allMacros.length})
            </button>
            {categories.map((cat) => (
              <button
                key={cat}
                onClick={() =>
                  setActiveCategory(activeCategory === cat ? null : cat)
                }
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all duration-200 ${
                  activeCategory === cat
                    ? "gold-gradient text-primary-foreground shadow-md shadow-primary/20"
                    : "bg-card border border-primary/10 text-secondary-foreground hover:border-primary/30 hover:text-foreground"
                }`}
              >
                {cat} ({stats[cat] || 0})
              </button>
            ))}
          </div>
        </motion.div>

        {/* Macro Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filtered.map((macro, i) => (
            <MacroCard
              key={macro.id}
              macro={macro}
              index={i}
              onUpdate={handleUpdate}
            />
          ))}
        </div>

        {!loading && filtered.length === 0 && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="text-center py-20"
          >
            <div className="w-16 h-16 rounded-2xl bg-card border border-primary/10 flex items-center justify-center mx-auto mb-4">
              <Search size={28} className="text-muted-foreground/40" />
            </div>
            <p className="text-muted-foreground">Tidak ada macro yang ditemukan</p>
          </motion.div>
        )}
      </main>

      {/* Add Note Modal */}
      <AnimatePresence>
        {showAdd && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-background/85 backdrop-blur-md z-50"
              onClick={() => setShowAdd(false)}
            />
            <div
              className="fixed inset-0 z-50 flex items-center justify-center p-4"
              onClick={() => setShowAdd(false)}
            >
              <motion.div
                initial={{ opacity: 0, scale: 0.9, y: 20 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.9, y: 20 }}
                transition={{ type: "spring", stiffness: 300, damping: 25 }}
                className="w-full max-w-lg rounded-3xl p-6 sm:p-8 shadow-2xl"
                style={{
                  background:
                    "linear-gradient(160deg, hsl(225 20% 11%), hsl(225 20% 8%))",
                  border: "1px solid hsl(42 30% 22%)",
                  boxShadow: "0 25px 80px hsl(42 82% 56% / 0.1)",
                }}
                onClick={(e) => e.stopPropagation()}
              >
                <div className="flex items-center justify-between mb-6">
                  <h2 className="text-xl font-bold font-display gold-text">
                    Tambah Note Baru
                  </h2>
                  <button
                    onClick={() => setShowAdd(false)}
                    className="p-2 rounded-xl bg-secondary/50 text-muted-foreground hover:text-foreground transition-all"
                  >
                    <X size={18} />
                  </button>
                </div>

                <div className="space-y-4">
                  <div>
                    <label className="text-xs font-bold uppercase tracking-wider text-primary/70 mb-2 block">
                      Kategori
                    </label>
                    <select
                      value={newCategory}
                      onChange={(e) => setNewCategory(e.target.value)}
                      className="w-full px-4 py-3 rounded-xl bg-card border border-primary/15 text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
                    >
                      {categories.map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="text-xs font-bold uppercase tracking-wider text-primary/70 mb-2 block">
                      Trigger
                    </label>
                    <input
                      value={newTrigger}
                      onChange={(e) => setNewTrigger(e.target.value)}
                      placeholder="contoh: /rep1"
                      className="w-full px-4 py-3 rounded-xl bg-card border border-primary/15 text-foreground text-sm font-mono focus:outline-none focus:ring-2 focus:ring-primary/30 placeholder:text-muted-foreground"
                    />
                  </div>

                  <div>
                    <label className="text-xs font-bold uppercase tracking-wider text-primary/70 mb-2 block">
                      Pesan
                    </label>
                    <textarea
                      value={newMessage}
                      onChange={(e) => setNewMessage(e.target.value)}
                      placeholder="Tulis pesan macro di sini..."
                      rows={6}
                      className="w-full px-4 py-3 rounded-xl bg-card border border-primary/15 text-foreground text-sm leading-relaxed focus:outline-none focus:ring-2 focus:ring-primary/30 resize-none placeholder:text-muted-foreground"
                    />
                  </div>

                  <button
                    onClick={handleAdd}
                    className="w-full flex items-center justify-center gap-2 px-4 py-3.5 rounded-2xl text-sm font-bold gold-gradient text-primary-foreground hover:shadow-lg hover:shadow-primary/25 hover:scale-[1.02] active:scale-[0.98] transition-all"
                  >
                    <Save size={18} />
                    Simpan Note
                  </button>
                </div>
              </motion.div>
            </div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
};

export default Index;
