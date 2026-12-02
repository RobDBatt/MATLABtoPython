import { SignIn } from '@clerk/nextjs'

export default function SignInPage() {
  return (
    <div className="flex items-center justify-center min-h-[60vh] px-4 py-10">
      <SignIn />
    </div>
  )
}
