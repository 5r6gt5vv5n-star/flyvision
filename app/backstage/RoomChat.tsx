import TeamChat from "./TeamChat";

export default function RoomChat({ id, admin }: { id: string; admin: boolean }) {
  return <TeamChat admin={admin} roomId={id} />;
}
