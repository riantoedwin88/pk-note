import { useState, useEffect } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { Zap, Mail, Lock, Loader2, UserPlus } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

const Auth = () => {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [mode, setMode] = useState<"login" | "bootstrap">("login");
  const [hasAdmin, setHasAdmin] = useState<boolean | null>(null);

  useEffect(() => {
    // Check if an admin already exists; if not, allow first-user signup (bootstrap)
    supabase
      .from("user_roles")
      .select("user_id", { count: "exact", head: true })
      .eq("role", "admin")
      .then(({ count }) => {
        const exists = (count ?? 0) > 0;
        setHasAdmin(exists);
        if (!exists) setMode("bootstrap");
      });
  }, []);

  if (loading) return null;
  if (user) return <Navigate to="/" replace />;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      if (mode === "bootstrap") {
        const { error } = await supabase.auth.signUp({
          email,
          password,
          options: { emailRedirectTo: `${window.location.origin}/` },
        });
        if (error) {
          toast.error(error.message);
        } else {
          toast.success("Akun admin berhasil dibuat. Silakan login.");
          setMode("login");
        }
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) toast.error(error.message);
        else navigate("/");
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-4 relative overflow-hidden">
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-1/4 left-1/4 w-[500px] h-[500px] bg-primary/10 rounded-full blur-[140px]" />
        <div className="absolute bottom-0 right-0 w-[400px] h-[400px] bg-accent/15 rounded-full blur-[120px]" />
      </div>

      <motion.div
        initial={{ opacity: 0, y: 20, scale: 0.96 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.5, ease: "easeOut" }}
        className="w-full max-w-md royal-panel rounded-3xl p-8 sm:p-10 relative z-10"
      >
        <div className="flex flex-col items-center text-center mb-8">
          <motion.div
            initial={{ rotate: -20, scale: 0.6 }}
            animate={{ rotate: 0, scale: 1 }}
            transition={{ type: "spring", stiffness: 150 }}
            className="w-16 h-16 rounded-2xl gold-gradient flex items-center justify-center gold-glow mb-5"
          >
            <Zap size={28} className="text-primary-foreground" />
          </motion.div>
          <h1 className="font-royal text-xs uppercase text-primary/80 mb-2">Winz Private Hub</h1>
          <h2 className="font-display text-3xl font-bold gold-text mb-2">
            {mode === "bootstrap" ? "Buat Akun Admin" : "Selamat Datang"}
          </h2>
          <p className="text-sm text-muted-foreground">
            {mode === "bootstrap"
              ? "Tidak ada admin terdaftar. Buat akun admin pertama Anda."
              : "Masuk untuk mengakses dashboard tim"}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="text-xs font-bold uppercase tracking-wider text-primary/70 mb-2 block">
              Email
            </label>
            <div className="relative">
              <Mail size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="anda@email.com"
                className="w-full pl-11 pr-4 py-3 rounded-xl bg-input border border-border text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary/50 transition-all"
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-bold uppercase tracking-wider text-primary/70 mb-2 block">
              Password
            </label>
            <div className="relative">
              <Lock size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <input
                type="password"
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimal 8 karakter"
                className="w-full pl-11 pr-4 py-3 rounded-xl bg-input border border-border text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary/50 transition-all"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full flex items-center justify-center gap-2 px-4 py-3.5 rounded-xl text-sm font-bold gold-gradient text-primary-foreground hover:scale-[1.02] active:scale-[0.98] transition-all disabled:opacity-60 disabled:cursor-not-allowed gold-glow"
          >
            {submitting ? (
              <Loader2 size={18} className="animate-spin" />
            ) : mode === "bootstrap" ? (
              <UserPlus size={18} />
            ) : null}
            {submitting ? "Memproses..." : mode === "bootstrap" ? "Daftar sebagai Admin" : "Masuk"}
          </button>
        </form>

        {hasAdmin && (
          <p className="text-center text-xs text-muted-foreground mt-6">
            Akun baru hanya bisa dibuat oleh admin
          </p>
        )}
      </motion.div>
    </div>
  );
};

export default Auth;
