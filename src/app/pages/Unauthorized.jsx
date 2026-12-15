
export default function Unauthorized() {
  return <div className="grid min-h-screen place-items-center bg-slate-50 px-6 text-center"><div><p className="text-sm font-semibold text-amber-700">Access restricted</p><h1 className="mt-2 text-3xl font-bold">You don’t have access</h1><p className="mt-3 max-w-md text-slate-500">Your session has ended or your account does not have permission to view this workspace.</p><a href="/" className="mt-6 inline-flex rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-800">Return to workspace</a></div></div>;
}
