import { backstageRoster } from "@/lib/backstage-voting-roster";
import { countryName } from "@/lib/countries";
import { prisma } from "@/lib/prisma";
import "./roster-preview.css";
import CountryFlag from "../CountryFlag";

export default async function RosterPreview() {
  const roster = await backstageRoster(prisma);
  if (!roster.length) return null;
  return (
    <div className="backstage-preview">
      <h3>Состав Backstage · 2027</h3>
      <p>Предпросмотр. В голосование попадут только конкурсанты.</p>
      {[false, true].map((guest) => {
        const group = roster.filter((p) => p.guest === guest);
        return (
          <details key={String(guest)} open={!guest}>
            <summary>
              {guest ? "Гости" : "Конкурсанты"} · {group.length}
            </summary>
            {group.map((p) => (
              <div key={p.id} className="roster-preview-row">
                <span>{String(p.runningOrder).padStart(2, "0")}</span>
                <CountryFlag code={p.countryCode} />
                <div>
                  <strong>{p.name}</strong>
                  <br />
                  <small>
                    {countryName(p.countryCode, "ru") || "Укажите страну"} ·{" "}
                    {p.song}
                  </small>
                </div>
              </div>
            ))}
          </details>
        );
      })}
    </div>
  );
}
