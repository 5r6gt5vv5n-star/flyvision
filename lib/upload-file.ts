/** Cloud deployments upload directly to object storage to avoid the function body-size limit. */
export async function uploadFile(endpoint:string,file:File,actId?:string) {
  const fields={name:file.name.slice(0,200),mimeType:file.type,bytes:file.size,actId};
  const send=async (body:object)=>{
    const response=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
    const result=await response.json();
    if(!response.ok)throw Error(result.error||'Ошибка загрузки');
    return result;
  };
  const prepared=await send({mode:'prepare',...fields});
  if(prepared.local){
    const form=new FormData();form.append('file',file);if(actId)form.append('actId',actId);
    const response=await fetch(endpoint,{method:'POST',body:form});const result=await response.json();
    if(!response.ok)throw Error(result.error||'Ошибка загрузки');return result;
  }
  const put=await fetch(prepared.url,{method:'PUT',headers:{'Content-Type':file.type},body:file});
  if(!put.ok)throw Error('Не удалось загрузить файл в облачное хранилище');
  return send({mode:'complete',token:prepared.token});
}
