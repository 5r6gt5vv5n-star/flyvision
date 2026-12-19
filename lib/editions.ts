export function editionHref(slug:string){
  return slug==="flyvision-2026"||slug==="china-2027"?"/"+slug:"/editions/"+encodeURIComponent(slug);
}
export function participantHref(slug:string,id:string){
  return "/editions/"+encodeURIComponent(slug)+"/participants/"+encodeURIComponent(id);
}
