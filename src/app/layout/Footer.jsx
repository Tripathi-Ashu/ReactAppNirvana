export default function Footer() {
  return (
    <footer className="w-full bg-[#3064e8] px-[50px] py-[10px]">
      <div className="mx-[-12px] flex items-center justify-between">
        <p className="m-0 text-[14px] leading-5 text-white">
          © {new Date().getFullYear()} GovCon360
        </p>
        <a href="#privacy" className="text-[16px] leading-5 text-white">
          Privacy
        </a>
      </div>
    </footer>
  );
}
