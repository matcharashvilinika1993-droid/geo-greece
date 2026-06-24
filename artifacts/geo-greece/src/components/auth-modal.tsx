import { useState } from "react";
import { useRegisterUser, useVerifyPhone, useLoginUser, useRequestPasswordReset, useResetPassword } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useLanguage } from "@/lib/language-context";
import { setSessionToken } from "@/lib/session-token";
import { Eye, EyeOff, Phone, Lock, ShieldCheck, KeyRound } from "lucide-react";

type Flow = "login" | "register" | "verify" | "forgot" | "reset";

interface AuthModalProps {
  open: boolean;
  onClose: () => void;
  onSuccess: (user: { userId: number; name: string; phone: string; membershipType?: string; avatar?: string | null }) => void;
}

export default function AuthModal({ open, onClose, onSuccess }: AuthModalProps) {
  const { t } = useLanguage();
  const [flow, setFlow] = useState<Flow>("login");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [devCode, setDevCode] = useState<string | null>(null);

  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [newPassword, setNewPassword] = useState("");

  const register = useRegisterUser();
  const verifyPhone = useVerifyPhone();
  const login = useLoginUser();
  const requestReset = useRequestPasswordReset();
  const resetPassword = useResetPassword();

  const loading =
    register.isPending || verifyPhone.isPending || login.isPending ||
    requestReset.isPending || resetPassword.isPending;

  const clearState = () => {
    setError("");
    setDevCode(null);
    setCode("");
  };

  const handleRegister = () => {
    if (!phone.trim() || !password.trim() || !name.trim()) {
      setError(t("Όλα τα πεδία είναι υποχρεωτικά", "ყველა ველის შევსება სავალდებულოა"));
      return;
    }
    if (password.length < 6) {
      setError(t("Ο κωδικός πρέπει να έχει τουλάχιστον 6 χαρακτήρες", "პაროლი უნდა შეიცავდეს მინიმუმ 6 სიმბოლოს"));
      return;
    }
    clearState();
    register.mutate(
      { data: { phone: phone.trim(), password, name: name.trim() } },
      {
        onSuccess: (res) => {
          if (res.devCode) setDevCode(res.devCode);
          setFlow("verify");
        },
        onError: (err: unknown) => {
          const msg = (err as { response?: { data?: { error?: string } } })?.response?.data?.error;
          setError(msg ?? t("Η εγγραφή απέτυχε. Προσπαθήστε ξανά.", "რეგისტრაცია ვერ მოხერხდა. სცადეთ თავიდან."));
        },
      },
    );
  };

  const handleVerify = () => {
    if (!code.trim()) { setError(t("Εισαγάγετε τον κωδικό επαλήθευσης", "შეიყვანეთ ვერიფიკაციის კოდი")); return; }
    clearState();
    verifyPhone.mutate(
      { data: { phone: phone.trim(), code: code.trim() } },
      {
        onSuccess: (user) => {
          const tok = (user as { sessionToken?: string }).sessionToken;
          if (tok) setSessionToken(tok);
          onSuccess(user);
          onClose();
        },
        onError: (err: unknown) => {
          const msg = (err as { response?: { data?: { error?: string } } })?.response?.data?.error;
          setError(msg ?? t("Μη έγκυρος ή ληγμένος κωδικός", "არასწორი ან ვადაგასული კოდი"));
        },
      },
    );
  };

  const handleLogin = () => {
    if (!phone.trim() || !password.trim()) { setError(t("Εισαγάγετε τηλέφωνο και κωδικό", "შეიყვანეთ ნომერი და პაროლი")); return; }
    clearState();
    login.mutate(
      { data: { phone: phone.trim(), password } },
      {
        onSuccess: (user) => {
          const tok = (user as { sessionToken?: string }).sessionToken;
          if (tok) setSessionToken(tok);
          onSuccess(user);
          onClose();
        },
        onError: (err: unknown) => {
          const msg = (err as { response?: { data?: { error?: string } } })?.response?.data?.error;
          setError(msg ?? t("Εισαγάγετε σωστό αριθμό ή κωδικό", "შეიყვანეთ სწორი ნომერი და პაროლი"));
        },
      },
    );
  };

  const handleRequestReset = () => {
    if (!phone.trim()) { setError(t("Εισαγάγετε τον αριθμό τηλεφώνου σας", "შეიყვანეთ ტელეფონის ნომერი")); return; }
    clearState();
    requestReset.mutate(
      { data: { phone: phone.trim() } },
      {
        onSuccess: (res) => {
          if (res.devCode) setDevCode(res.devCode);
          setFlow("reset");
        },
        onError: (err: unknown) => {
          const msg = (err as { response?: { data?: { error?: string } } })?.response?.data?.error;
          setError(msg ?? t("Ο αριθμός τηλεφώνου δεν βρέθηκε", "ტელეფონის ნომერი ვერ მოიძებნა"));
        },
      },
    );
  };

  const handleResetPassword = () => {
    if (!code.trim() || !newPassword.trim()) { setError(t("Εισαγάγετε τον κωδικό και τον νέο κωδικό πρόσβασης", "შეიყვანეთ კოდი და ახალი პაროლი")); return; }
    if (newPassword.length < 6) { setError(t("Ο κωδικός πρέπει να έχει τουλάχιστον 6 χαρακτήρες", "პაროლი უნდა შეიცავდეს მინიმუმ 6 სიმბოლოს")); return; }
    clearState();
    resetPassword.mutate(
      { data: { phone: phone.trim(), code: code.trim(), newPassword } },
      {
        onSuccess: () => {
          setFlow("login");
          setCode("");
          setNewPassword("");
          setError("");
        },
        onError: (err: unknown) => {
          const msg = (err as { response?: { data?: { error?: string } } })?.response?.data?.error;
          setError(msg ?? t("Μη έγκυρος ή ληγμένος κωδικός", "არასწორი ან ვადაგასული კოდი"));
        },
      },
    );
  };

  const switchFlow = (f: Flow) => {
    clearState();
    setFlow(f);
  };

  const handleClose = () => {
    clearState();
    setFlow("login");
    onClose();
  };

  return (
    <Dialog open={open} onOpenChange={(o) => { if (!o) handleClose(); }}>
      <DialogContent className="sm:max-w-md bg-card border-border/60 text-foreground">
        <DialogHeader>
          <DialogTitle className="text-primary text-xl font-bold text-center">
            {flow === "login" && t("Σύνδεση", "შესვლა")}
            {flow === "register" && t("Εγγραφή", "რეგისტრაცია")}
            {flow === "verify" && t("Επαλήθευση τηλεφώνου", "ტელეფონის ვერიფიკაცია")}
            {flow === "forgot" && t("Επαναφορά κωδικού", "პაროლის აღდგენა")}
            {flow === "reset" && t("Εισαγάγετε νέο κωδικό", "შეიყვანეთ ახალი პაროლი")}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4 pt-2">

          {/* Login flow */}
          {flow === "login" && (
            <>
              <div className="relative">
                <Phone className="absolute left-3 top-3 w-4 h-4 text-muted-foreground" />
                <Input
                  type="tel"
                  placeholder="+30 69... / +995 5..."
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="pl-9 bg-background"
                  onKeyDown={(e) => e.key === "Enter" && handleLogin()}
                />
              </div>
              <div className="relative">
                <Lock className="absolute left-3 top-3 w-4 h-4 text-muted-foreground" />
                <Input
                  type={showPassword ? "text" : "password"}
                  placeholder={t("Κωδικός", "პაროლი")}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="pl-9 pr-9 bg-background"
                  onKeyDown={(e) => e.key === "Enter" && handleLogin()}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-3 text-muted-foreground hover:text-foreground"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              <Button
                onClick={handleLogin}
                disabled={loading}
                className="w-full bg-primary text-black hover:bg-primary/90 font-bold"
              >
                {loading ? t("Σύνδεση...", "შედის...") : t("Σύνδεση", "შესვლა")}
              </Button>
              <div className="flex flex-col gap-1 text-sm text-center text-muted-foreground">
                <button onClick={() => switchFlow("register")} className="hover:text-primary transition-colors">
                  {t("Δεν έχετε λογαριασμό;", "არ გაქვთ ანგარიში?")} <span className="text-primary font-medium">{t("Εγγραφή", "რეგისტრაცია")}</span>
                </button>
                <button onClick={() => switchFlow("forgot")} className="hover:text-primary transition-colors">
                  {t("Ξεχάσατε τον κωδικό;", "დაგავიწყდათ პაროლი?")}
                </button>
              </div>
            </>
          )}

          {/* Register flow */}
          {flow === "register" && (
            <>
              <div className="relative">
                <img src="/user.png" alt="" className="absolute left-3 top-3 w-4 h-4 object-contain" />
                <Input
                  placeholder={t("Όνομα και επώνυμο", "სახელი და გვარი")}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="pl-9 bg-background"
                />
              </div>
              <div className="relative">
                <Phone className="absolute left-3 top-3 w-4 h-4 text-muted-foreground" />
                <Input
                  type="tel"
                  placeholder="+30 69... / +995 5..."
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="pl-9 bg-background"
                />
              </div>
              <div className="relative">
                <Lock className="absolute left-3 top-3 w-4 h-4 text-muted-foreground" />
                <Input
                  type={showPassword ? "text" : "password"}
                  placeholder={t("Κωδικός (ελάχ. 6 χαρακτήρες)", "პაროლი (მინ. 6 სიმბოლო)")}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="pl-9 pr-9 bg-background"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-3 text-muted-foreground hover:text-foreground"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              <Button
                onClick={handleRegister}
                disabled={loading}
                className="w-full bg-primary text-black hover:bg-primary/90 font-bold"
              >
                {loading ? t("Αποστολή...", "იგზავნება...") : t("Εγγραφή και αποστολή κωδικού", "რეგისტრაცია და კოდის გაგზავნა")}
              </Button>
              <p className="text-xs text-center text-muted-foreground">
                {t("Ένας 6ψήφιος κωδικός SMS θα σταλεί στον αριθμό σας", "6-ნიშნა SMS კოდი გამოიგზავნება თქვენს ნომერზე")}
              </p>
              <button
                onClick={() => switchFlow("login")}
                className="block w-full text-sm text-center text-muted-foreground hover:text-primary"
              >
                {t("Έχετε ήδη λογαριασμό;", "უკვე გაქვთ ანგარიში?")} <span className="text-primary font-medium">{t("Σύνδεση", "შესვლა")}</span>
              </button>
            </>
          )}

          {/* Verify phone flow */}
          {flow === "verify" && (
            <>
              <div className="text-center text-sm text-muted-foreground mb-2">
                {t("Στείλαμε έναν 6ψήφιο κωδικό στο", "გამოგიგზავნეთ 6-ნიშნა კოდი ნომერზე")} <strong className="text-foreground">{phone}</strong>
              </div>
              {devCode && (
                <div className="bg-yellow-900/30 border border-yellow-600/40 rounded-lg px-4 py-3 text-sm text-center">
                  <span className="text-yellow-400 font-bold">{t("Λειτουργία προγραμματιστή — ο κωδικός σας: ", "სატესტო რეჟიმი — თქვენი კოდი: ")}</span>
                  <span className="font-mono text-lg text-yellow-300 tracking-widest">{devCode}</span>
                </div>
              )}
              <div className="relative">
                <ShieldCheck className="absolute left-3 top-3 w-4 h-4 text-muted-foreground" />
                <Input
                  placeholder={t("6ψήφιος κωδικός", "6-ნიშნა კოდი")}
                  value={code}
                  onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                  className="pl-9 bg-background text-center text-xl tracking-widest font-mono"
                  maxLength={6}
                  onKeyDown={(e) => e.key === "Enter" && handleVerify()}
                />
              </div>
              <Button
                onClick={handleVerify}
                disabled={loading || code.length !== 6}
                className="w-full bg-primary text-black hover:bg-primary/90 font-bold"
              >
                {loading ? t("Επαλήθευση...", "მოწმდება...") : t("Επαλήθευση τηλεφώνου", "ტელეფონის ვერიფიკაცია")}
              </Button>
              <button
                onClick={() => switchFlow("register")}
                className="block w-full text-sm text-center text-muted-foreground hover:text-primary"
              >
                ← {t("Επιστροφή στην εγγραφή", "რეგისტრაციაზე დაბრუნება")}
              </button>
            </>
          )}

          {/* Forgot password — enter phone */}
          {flow === "forgot" && (
            <>
              <p className="text-sm text-muted-foreground text-center">
                {t("Εισαγάγετε τον αριθμό τηλεφώνου του λογαριασμού σας και θα σας στείλουμε κωδικό επαναφοράς.", "შეიყვანეთ თქვენი ანგარიშის ტელეფონის ნომერი და გამოგიგზავნით აღდგენის კოდს.")}
              </p>
              <div className="relative">
                <Phone className="absolute left-3 top-3 w-4 h-4 text-muted-foreground" />
                <Input
                  type="tel"
                  placeholder="+30 69... / +995 5..."
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="pl-9 bg-background"
                  onKeyDown={(e) => e.key === "Enter" && handleRequestReset()}
                />
              </div>
              <Button
                onClick={handleRequestReset}
                disabled={loading}
                className="w-full bg-primary text-black hover:bg-primary/90 font-bold"
              >
                {loading ? t("Αποστολή...", "იგზავნება...") : t("Αποστολή κωδικού επαναφοράς", "აღდგენის კოდის გაგზავნა")}
              </Button>
              <button
                onClick={() => switchFlow("login")}
                className="block w-full text-sm text-center text-muted-foreground hover:text-primary"
              >
                ← {t("Επιστροφή στη σύνδεση", "შესვლაზე დაბრუნება")}
              </button>
            </>
          )}

          {/* Reset password — enter code + new password */}
          {flow === "reset" && (
            <>
              <div className="text-center text-sm text-muted-foreground mb-2">
                {t("Εισαγάγετε τον κωδικό που στάλθηκε στο", "შეიყვანეთ კოდი, რომელიც გამოიგზავნა ნომერზე")} <strong className="text-foreground">{phone}</strong>
              </div>
              {devCode && (
                <div className="bg-yellow-900/30 border border-yellow-600/40 rounded-lg px-4 py-3 text-sm text-center">
                  <span className="text-yellow-400 font-bold">{t("Λειτουργία προγραμματιστή — ο κωδικός σας: ", "სატესტო რეჟიმი — თქვენი კოდი: ")}</span>
                  <span className="font-mono text-lg text-yellow-300 tracking-widest">{devCode}</span>
                </div>
              )}
              <div className="relative">
                <ShieldCheck className="absolute left-3 top-3 w-4 h-4 text-muted-foreground" />
                <Input
                  placeholder={t("6ψήφιος κωδικός επαναφοράς", "6-ნიშნა აღდგენის კოდი")}
                  value={code}
                  onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                  className="pl-9 bg-background text-center text-xl tracking-widest font-mono"
                  maxLength={6}
                />
              </div>
              <div className="relative">
                <KeyRound className="absolute left-3 top-3 w-4 h-4 text-muted-foreground" />
                <Input
                  type={showPassword ? "text" : "password"}
                  placeholder={t("Νέος κωδικός (ελάχ. 6 χαρακτήρες)", "ახალი პაროლი (მინ. 6 სიმბოლო)")}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="pl-9 pr-9 bg-background"
                  onKeyDown={(e) => e.key === "Enter" && handleResetPassword()}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-3 text-muted-foreground hover:text-foreground"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              <Button
                onClick={handleResetPassword}
                disabled={loading || code.length !== 6}
                className="w-full bg-primary text-black hover:bg-primary/90 font-bold"
              >
                {loading ? t("Ενημέρωση...", "ნახლდება...") : t("Ορισμός νέου κωδικού", "ახალი პაროლის დაყენება")}
              </Button>
              <button
                onClick={() => switchFlow("login")}
                className="block w-full text-sm text-center text-muted-foreground hover:text-primary"
              >
                ← {t("Επιστροφή στη σύνδεση", "შესვლაზე დაბრუნება")}
              </button>
            </>
          )}

          {/* Error display */}
          {error && (
            <div className="bg-destructive/20 border border-destructive/40 rounded-lg px-4 py-2 text-sm text-destructive text-center">
              {error}
            </div>
          )}

          {/* Success banner after reset */}
          {flow === "login" && resetPassword.isSuccess && (
            <div className="bg-green-900/30 border border-green-600/40 rounded-lg px-4 py-2 text-sm text-green-400 text-center">
              {t("Ο κωδικός ενημερώθηκε! Μπορείτε τώρα να συνδεθείτε.", "პაროლი განახლდა! ახლა შეგიძლიათ შეხვიდეთ.")}
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
