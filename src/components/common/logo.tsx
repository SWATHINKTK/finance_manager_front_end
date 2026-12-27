import Image from "next/image";

import logo from "@/assets/logo.png";

/** The app's icon. The name next to it says the same, so it is hidden from screen readers. */
export function Logo({ className }: { className?: string }) {
  return <Image src={logo} alt="" unoptimized priority className={className} />;
}
