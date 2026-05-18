import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowLeft, UserPlus, Trash2, Loader2, Shield, User as UserIcon } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";

type TeamUser = {
  id: string;
  email: string | null;
  created_at: string;
  roles: string[];
};

const Admin = () => {
  const { session, user } = useAuth();
  const [users, setUsers] = useState<TeamUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<"member" | "admin">("member");

  const load = async () => {
    setLoading(true);
    const { data, error } = await supabase.functions.invoke("list-users");
    if (error) toast.error(error.message);
    else setUsers((data as { users: TeamUser[] }).users ?? []);
    setLoading(false);
  };

  useEffect(() => {
    if (session) load();
  }, [session]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreating(true);
    const { data, error } = await supabase.functions.invoke("create-user", {
      body: { email, password, role },
    });
    setCreating(false);
    if (error || (data as { error?: string })?.error) {
      toast.error((data as { error?: string })?.error ?? error?.message ?? "Gagal");
      return;
    }
    toast.success("Akun berhasil dibuat");
    setEmail("");
    setPassword("");
    setRole("member");
    load();
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Hapus user ini? Tindakan tidak dapat dibatalkan.")) return;
    const { data, error } = await supabase.functions.invoke("delete-user", {
      body: { user_id: id },
    });
    if (error || (data as { error?: string })?.error) {
      toast.error((data as { error?: string })?.error ?? error?.message ?? "Gagal");
      return;
    }
    toast.success("User dihapus");
    load();
  };

  return (
    <div className="min-h-screen relative">
      <header className="border-b border-primary/10 sticky top-0 z-40 bg-background/60 backdrop-blur-2xl">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-5 flex items-center justify-between">
          <Link
            to="/"
            className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors"
          >
            <ArrowLeft size={16} />
            Kembali ke Dashboard
          </Link>
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-card border border-primary/20">
            <Shield size={14} className="text-primary" />
            <span className="text-xs font-bold font-royal text-primary">ADMIN PANEL</span>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-8">
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="royal-panel rounded-3xl p-6 sm:p-8"
        >
          <div className="flex items-center gap-3 mb-6">
            <div className="w-11 h-11 rounded-xl gold-gradient flex items-center justify-center gold-glow">
              <UserPlus size={20} className="text-primary-foreground" />
            </div>
            <div>
              <h2 className="font-display text-2xl font-bold gold-text">Buat Akun Baru</h2>
              <p className="text-xs text-muted-foreground mt-0.5">
                Tambahkan anggota tim Anda di sini
              </p>
            </div>
          </div>

          <form onSubmit={handleCreate} className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-bold uppercase tracking-wider text-primary/70 mb-2 block">
                Email
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="anggota@email.com"
                className="w-full px-4 py-3 rounded-xl bg-input border border-border text-sm focus:outline-none focus:ring-2 focus:ring-primary/40"
              />
            </div>
            <div>
              <label className="text-xs font-bold uppercase tracking-wider text-primary/70 mb-2 block">
                Password
              </label>
              <input
                type="text"
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Min. 8 karakter"
                className="w-full px-4 py-3 rounded-xl bg-input border border-border text-sm font-mono focus:outline-none focus:ring-2 focus:ring-primary/40"
              />
            </div>
            <div>
              <label className="text-xs font-bold uppercase tracking-wider text-primary/70 mb-2 block">
                Peran
              </label>
              <select
                value={role}
                onChange={(e) => setRole(e.target.value as "member" | "admin")}
                className="w-full px-4 py-3 rounded-xl bg-input border border-border text-sm focus:outline-none focus:ring-2 focus:ring-primary/40"
              >
                <option value="member">Member</option>
                <option value="admin">Admin</option>
              </select>
            </div>
            <div className="flex items-end">
              <button
                type="submit"
                disabled={creating}
                className="w-full flex items-center justify-center gap-2 px-4 py-3 rounded-xl text-sm font-bold gold-gradient text-primary-foreground hover:scale-[1.02] active:scale-[0.98] transition-all disabled:opacity-60"
              >
                {creating ? <Loader2 size={16} className="animate-spin" /> : <UserPlus size={16} />}
                {creating ? "Membuat..." : "Buat Akun"}
              </button>
            </div>
          </form>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="royal-panel rounded-3xl p-6 sm:p-8"
        >
          <h2 className="font-display text-2xl font-bold gold-text mb-6">
            Anggota Tim ({users.length})
          </h2>
          {loading ? (
            <div className="flex justify-center py-10">
              <Loader2 className="animate-spin text-primary" />
            </div>
          ) : (
            <div className="space-y-2">
              {users.map((u) => {
                const isAdmin = u.roles.includes("admin");
                const isSelf = u.id === user?.id;
                return (
                  <div
                    key={u.id}
                    className="flex items-center justify-between p-4 rounded-xl bg-card/60 border border-border hover:border-primary/30 transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                          isAdmin ? "gold-gradient" : "bg-secondary"
                        }`}
                      >
                        {isAdmin ? (
                          <Shield size={16} className="text-primary-foreground" />
                        ) : (
                          <UserIcon size={16} className="text-secondary-foreground" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold truncate">{u.email}</p>
                        <p className="text-xs text-muted-foreground">
                          {isAdmin ? "Administrator" : "Member"}
                          {isSelf && " · Anda"}
                        </p>
                      </div>
                    </div>
                    {!isSelf && (
                      <button
                        onClick={() => handleDelete(u.id)}
                        className="p-2.5 rounded-lg bg-destructive/10 text-destructive hover:bg-destructive/20 transition-colors"
                        title="Hapus user"
                      >
                        <Trash2 size={16} />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </motion.div>
      </main>
    </div>
  );
};

export default Admin;
