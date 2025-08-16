import { SignUp } from "@clerk/nextjs";

export default function Page() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-muted/20">
      <SignUp afterSignUpUrl="/subscribe" />
    </div>
  );
}