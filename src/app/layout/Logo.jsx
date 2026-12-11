import { Link } from "react-router";

export default function Logo() {
  return (
    <Link to="/accounts" className="mt-[17px] flex shrink-0 items-start gap-[9px] self-start text-white">
      <img
        src="/govconLogo.png"
        alt=""
        className="h-[46px] w-auto mix-blend-screen [filter:grayscale(1)_contrast(3)]"
      />
      <div>
        <div className="text-[36px] font-bold leading-[42px] tracking-tight">GovCon360</div>
        <div className="text-[12px] font-semibold leading-[18px]">Powered by Nirvana Logic</div>
      </div>
    </Link>
  );
}