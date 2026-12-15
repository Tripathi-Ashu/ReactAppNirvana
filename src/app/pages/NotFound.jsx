

export default function NotFound({ navigate }) {
  return <div className="grid min-h-screen place-items-center bg-slate-50 px-6 text-center"><div><p className="text-sm font-semibold text-blue-700">404 error</p><h1 className="mt-2 text-3xl font-bold">Page not found</h1><p className="mt-3 text-slate-500">The page you’re looking for doesn’t exist.</p><button onClick={() => navigate("/")} className="mt-6 rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-800">Back to workspace</button></div></div>;
}
