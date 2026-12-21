import { Link } from "react-router";

export default function Logo() {
  return (
    <Link to="/accounts" className="flex min-w-0 shrink items-center gap-2 text-white sm:mt-[17px] sm:shrink-0 sm:items-start sm:gap-[9px] sm:self-start">
      <img
        src="/govconLogo.png"
        alt=""
        className="h-8 w-auto shrink-0 mix-blend-screen [filter:grayscale(1)_contrast(3)] sm:h-[46px]"
      />
      <div className="min-w-0">
        <div className="whitespace-nowrap text-[24px] font-bold leading-[30px] tracking-tight sm:text-[36px] sm:leading-[42px]">GovCon360</div>
        <div className="whitespace-nowrap text-[9px] font-semibold leading-3 sm:text-[12px] sm:leading-[18px]">Powered by Nirvana Logic</div>
      </div>
    </Link>
  );
}