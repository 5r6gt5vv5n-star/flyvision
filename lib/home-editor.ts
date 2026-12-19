export const HOME_DRAFT_KEY="private:home:working";
export const homeFields:Record<string,{key:string;max:number;image?:boolean}> = {
  homeTitle:{key:"home.hero.title",max:180},homeTitleEn:{key:"home.hero.title.en",max:180},
  homeSubtitle:{key:"home.hero.subtitle",max:180},homeSubtitleEn:{key:"home.hero.subtitle.en",max:180},
  homeImage:{key:"home.hero.image",max:260,image:true},homeLogo:{key:"home.hero.logo",max:260,image:true},
  homeEdition:{key:"home.activeEdition",max:90},home2026Image:{key:"home.card.2026.image",max:260,image:true},
  concertTitle:{key:"concert.2026.title",max:180},concertDate:{key:"concert.2026.date",max:180},
  concertButton:{key:"concert.2026.button",max:80},concertImage:{key:"concert.2026.image",max:260,image:true},
};
export type HomeDraft={revision:number;values:Record<string,string>};
export function parseHomeDraft(value:unknown):HomeDraft {
  if(value&&typeof value==="object"&&!Array.isArray(value)){
    const draft=value as Record<string,unknown>;
    if(typeof draft.revision==="number"&&draft.values&&typeof draft.values==="object"&&!Array.isArray(draft.values))return {revision:draft.revision,values:Object.fromEntries(Object.entries(draft.values).filter(([key,val])=>key in homeFields&&typeof val==="string"))};
  }
  return {revision:0,values:{}};
}
