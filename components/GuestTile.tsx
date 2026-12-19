import type { ReactNode } from "react";
import Link from "next/link";
import MediaSlot from "./MediaSlot";

type Props = {
  href: string;
  photo?: string | null;
  photoId?: string;
  name: ReactNode;
  label: ReactNode;
  color: string;
};

export default function GuestTile({href, photo, photoId, name, label, color}: Props) {
  return (
    <Link href={href} className={`guest-tile guest-tile--${color}`}>
      <MediaSlot contentId={photoId} src={photo} ratio="1 / 1" className="guest-tile-bg"/>
      <div className="guest-tile-shape guest-tile-shape-1" />
      <div className="guest-tile-shape guest-tile-shape-2" />
      <div className="guest-tile-content">
        <h3 className="guest-tile-name">{name}</h3>
        <span className="guest-tile-label">{label}</span>
        <span className="guest-tile-line" />
      </div>
    </Link>
  );
}
