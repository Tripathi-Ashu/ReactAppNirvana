export default function Footer() {
  return (
    <footer className="w-full bg-[#3064e8] px-4 py-[10px] sm:px-[50px]">
      <div className="flex items-center justify-between gap-3">
        <p className="m-0 text-[14px] leading-5 text-white">
          © {new Date().getFullYear()} GovCon360
        </p>
        <a href="#privacy" className="shrink-0 text-[14px] leading-5 text-white sm:text-[16px]">
          Privacy
        </a>
      </div>
    </footer>
  );
}
