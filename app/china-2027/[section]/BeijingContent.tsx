"use client";
import { useLocale } from "@/components/LocaleProvider";
import { SiteText, useVisualContent } from "@/components/VisualContent";
import MediaSlot from "@/components/MediaSlot";
import type { beijingSections } from "@/lib/beijing-sections";
export default function BeijingContent({
  item,
}: {
  item: (typeof beijingSections)[number];
}) {
  const content = useVisualContent(),
    locale = useLocale();
  const id = (key: string) => "visual:text:beijing." + item.slug + "." + key;
  const value = (key: string) =>
    content[id(key) + (locale === "en" ? ":en" : "")] || content[id(key)];
  const text = (key: string) => <SiteText contentId={id(key)} fallback="" />;
  return (
    <>
      <header className="edition-intro">
        <p className="fv-eyebrow">Flyvision China · 2027</p>
        <h1>
          <SiteText
            contentId={id("title")}
            fallback={item.ru}
            english={item.en}
          />
        </h1>
        {value("intro") && <p className="fv-media-intro">{text("intro")}</p>}
      </header>
      <div className="beijing-blocks">
        {item.blocks.map((_, i) => {
          const photo = "visual:image:beijing." + item.slug + "." + i,
            heading = "heading." + i,
            body = "body." + i;
          if (!content[photo] && !value(heading) && !value(body)) return null;
          return (
            <article key={photo}>
              {content[photo] && (
                <MediaSlot contentId={photo} ratio="16 / 10" />
              )}
              {value(heading) && <h2>{text(heading)}</h2>}
              {value(body) && <p>{text(body)}</p>}
            </article>
          );
        })}
      </div>
    </>
  );
}
