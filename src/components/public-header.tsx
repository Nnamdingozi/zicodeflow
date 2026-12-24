
import Image from "next/image";

type PublicHeaderProps = {
  className?: string;
};

export function PublicHeader({
  className = "",
}: PublicHeaderProps) {
  return (

    <header className={`mb-8 w-full ${className}`}>

      <div className="overflow-hidden rounded-xl border bg-muted">
        <Image
          src="/zicoded.png"
          alt="Zicoded"
          width={1200}
          height={400}
          priority
          className="h-auto w-full object-cover"
        />
      </div>
    </header>
  );
}
