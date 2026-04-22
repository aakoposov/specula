import logoImg from "figma:asset/chad_8969010a3a1942688f1aa1c0aaccccbe.png";

export function Logo({ className = "w-10 h-10" }: { className?: string }) {
  return (
    <img
      src={logoImg}
      alt="Specula Logo"
      className={className}
    />
  );
}
