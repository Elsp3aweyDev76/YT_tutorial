import { SignUp } from "@clerk/nextjs";

export default function SignUpPage() {
  return (
    <div
      dir="rtl"
      className="flex min-h-[calc(100vh-4rem)] w-full items-center justify-center bg-zinc-950 px-4 py-10"
    >
      <div className="w-full max-w-md space-y-4">
        <div className="text-center">
          <h1 className="text-xl font-bold text-white">إنشاء حساب جديد</h1>
          <p className="mt-1 text-xs text-zinc-400">
            سجّل في StreamTube لرفع الفيديوهات وإدارة مكتبتك والاشتراكات.
          </p>
        </div>

        <div className="flex justify-center">
          <SignUp
            path="/sign-up"
            routing="path"
            signInUrl="/sign-in"
            afterSignOutUrl="/"
          />
        </div>
      </div>
    </div>
  );
}
