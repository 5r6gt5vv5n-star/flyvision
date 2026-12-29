import type { ReactNode } from "react";
import LinkArrow from "./LinkArrow";
import Link from "next/link";
import MediaSlot from "./MediaSlot";

type Props = {
  priority?: boolean;
  href: string;
  photo?: string | null;
  photoId?: string;
  name: ReactNode;
  label: ReactNode;
  color: string;
  position?: string;
};

export default function GuestTile({priority, href, photo, photoId, name, label, color, position}: Props) {
  return (
    <Link href={href} className={`guest-tile guest-tile--${color}`}>
      <MediaSlot priority={priority} contentId={photoId} src={photo} position={position} ratio="1 / 1" className="guest-tile-bg"/>
      <div className="guest-tile-content">
        <h3 className="guest-tile-name">{name}</h3>
        <span className="guest-tile-label">{label}</span>
        <span className="guest-arrow" aria-hidden="true"><LinkArrow/></span>
      </div>
    </Link>
  );
}
