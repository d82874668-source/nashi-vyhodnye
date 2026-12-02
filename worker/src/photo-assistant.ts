export interface PhotoEnv {
  BOT_TOKEN: string;
  OPENAI_API_KEY?: string;
  OPENAI_MODEL?: string;
  PHOTO_VISION_MODEL?: string;
  PHOTO_EDIT_MODEL?: string;
}
export interface PhotoResult { kind: "analysis" | "edit"; text: string; image?: Uint8Array; }
const MAX_PHOTO_BYTES = 18 * 1024 * 1024;

function wantsEdit(caption: string): boolean {
  return /(?:^\/edit\b|обработай|отредактируй|улучши\s+(?:качество|фото|снимок)|убери\s+фон|замени\s+фон|измени\s+фон|размой\s+фон|удали\s+(?:объект|предмет|надпись)|убери\s+(?:объект|предмет|надпись)|добавь\s+(?:на\s+фото|объект)|сделай\s+в\s+стиле|перерисуй|преобразуй\s+фото)/i.test(String(caption || "").toLocaleLowerCase("ru").replace(/ё/g,"е"));
}
async function downloadTelegramPhoto(env: PhotoEnv, message: any): Promise<{bytes:Uint8Array;mime:string}> {
  const photos = Array.isArray(message?.photo) ? message.photo : [];
  const best = photos[photos.length-1];
  const fileId = String(best?.file_id || message?.document?.file_id || "");
  if (!fileId) throw new Error("Не удалось получить фотографию из сообщения.");
  if (Number(best?.file_size || message?.document?.file_size || 0) > MAX_PHOTO_BYTES) throw new Error("Фотография слишком большая. Отправьте изображение до 18 МБ.");
  const infoResponse = await fetch("https://api.telegram.org/bot"+env.BOT_TOKEN+"/getFile?file_id="+encodeURIComponent(fileId));
  const info:any = await infoResponse.json();
  const path = info?.result?.file_path;
  if (!infoResponse.ok || !info?.ok || !path) throw new Error("Telegram не смог подготовить фотографию.");
  const response = await fetch("https://api.telegram.org/file/bot"+env.BOT_TOKEN+"/"+path);
  if (!response.ok) throw new Error("Не удалось скачать фотографию из Telegram.");
  const blob = await response.blob();
  if (!blob.size || blob.size > MAX_PHOTO_BYTES) throw new Error("Фотография пустая или превышает лимит 18 МБ.");
  const mime = /^image\/(?:jpeg|png|webp|gif)$/i.test(blob.type) ? blob.type : "image/jpeg";
  return {bytes:new Uint8Array(await blob.arrayBuffer()),mime};
}
function toBase64(bytes:Uint8Array):string {
  let out="";
  for(let i=0;i<bytes.length;i+=0x8000) out+=String.fromCharCode(...bytes.subarray(i,i+0x8000));
  return btoa(out);
}
function responseText(data:any):string {
  if(typeof data?.output_text==="string" && data.output_text.trim()) return data.output_text.trim();
  const parts:string[]=[];
  for(const item of Array.isArray(data?.output)?data.output:[]) for(const part of Array.isArray(item?.content)?item.content:[]) if(typeof part?.text==="string") parts.push(part.text);
  return parts.join("\n").trim();
}
export async function processTelegramPhoto(env:PhotoEnv,message:any):Promise<PhotoResult> {
  if(!env.OPENAI_API_KEY) throw new Error("Обработка фотографий пока не подключена: в Cloudflare Worker нужен OPENAI_API_KEY.");
  const caption=String(message?.caption||"").trim().slice(0,1500);
  const {bytes,mime}=await downloadTelegramPhoto(env,message);
  if(wantsEdit(caption)) {
    const instruction=caption.replace(/^\/edit\s*/i,"").trim();
    if(!instruction) throw new Error("Напишите, что изменить на фото: например, «убери фон» или «сделай фон вечерним городом».");
    const form=new FormData();
    form.append("model",String(env.PHOTO_EDIT_MODEL||"gpt-image-2.5-sunburst"));
    form.append("prompt","Edit the supplied photograph according to the user's instruction. Preserve people's identity, natural appearance, pose and important details unless explicitly asked to change them. Make only the requested changes and produce a realistic polished result. User instruction: "+instruction);
    form.append("output_format","png");
    form.append("image[]",new File([bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength) as ArrayBuffer],mime==="image/png"?"photo.png":mime==="image/webp"?"photo.webp":"photo.jpg",{type:mime}));
    const r=await fetch("https://api.openai.com/v1/images/edits",{method:"POST",headers:{Authorization:"Bearer "+env.OPENAI_API_KEY},body:form,signal:AbortSignal.timeout(120000)});
    if(!r.ok){const detail=await r.text().catch(()=>"");console.warn("Photo edit API failed",r.status,detail.slice(0,400));throw new Error(r.status===401?"Ключ OpenAI недействителен. Проверьте OPENAI_API_KEY.":r.status===429?"Сервис обработки изображений временно ограничил запрос. Попробуйте позже.":"Не получилось обработать фото. Попробуйте уточнить запрос или отправить его ещё раз.");}
    const result:any=await r.json(),encoded=result?.data?.[0]?.b64_json;
    if(typeof encoded!=="string"||!encoded)throw new Error("Сервис обработки не вернул готовое изображение.");
    const binary=atob(encoded),image=new Uint8Array(binary.length);
    for(let i=0;i<binary.length;i++)image[i]=binary.charCodeAt(i);
    return {kind:"edit",text:"Готово! Обработала фотографию по твоему запросу.",image};
  }
  const intent=caption?"Комментарий или вопрос пользователя к фотографии: "+caption:"Пользователь прислал фото без подписи. Кратко опиши его содержимое и предложи один уместный следующий шаг.";
  const prompt=[
    "Ты — Катюша, визуальный помощник пары в Telegram. Анализируй только то, что действительно видно.",
    "Сначала кратко опиши изображение, затем ответь на намерение пользователя.",
    "Для меню, афиши, вывески, расписания или документа распознай читаемый текст, названия, цены, даты, время, адреса и условия. Сохраняй валюту и формулировки; нечитаемое отмечай, не додумывай.",
    "Для достопримечательности или заведения предложи вероятное название только при достаточных визуальных основаниях. Отделяй факт от предположения; если не уверен, попроси город/район или другой ракурс. Не выдумывай адрес.",
    "Для одежды и образа дай доброжелательную конкретную обратную связь по цветам, посадке, стилю и уместности. Не делай выводов о личности, здоровье, возрасте и других чувствительных характеристиках.",
    "Для фотографии оцени композицию, свет, резкость и кадрирование и предложи практичные улучшения.",
    "Не идентифицируй людей. Отвечай по-русски, естественно и по делу.",intent
  ].join("\n");
  const r=await fetch("https://api.openai.com/v1/responses",{method:"POST",headers:{Authorization:"Bearer "+env.OPENAI_API_KEY,"Content-Type":"application/json"},body:JSON.stringify({model:String(env.PHOTO_VISION_MODEL||env.OPENAI_MODEL||"gpt-4o-mini"),input:[{role:"user",content:[{type:"input_text",text:prompt},{type:"input_image",image_url:"data:"+mime+";base64,"+toBase64(bytes),detail:"high"}]}],max_output_tokens:750}),signal:AbortSignal.timeout(60000)});
  if(!r.ok){const detail=await r.text().catch(()=>"");console.warn("Photo vision API failed",r.status,detail.slice(0,400));throw new Error(r.status===401?"Ключ OpenAI недействителен. Проверьте OPENAI_API_KEY.":r.status===429?"Сервис анализа фото временно ограничил запрос. Попробуйте позже.":"Не получилось распознать фотографию. Попробуйте отправить её ещё раз.");}
  const answer=responseText(await r.json());
  if(!answer)throw new Error("Не удалось получить описание фотографии.");
  return {kind:"analysis",text:answer.slice(0,3500)};
}
export async function sendTelegramPhoto(env:PhotoEnv,chatId:number,photo:Uint8Array,caption:string,replyTo?:number):Promise<boolean>{
  const form=new FormData();form.append("chat_id",String(chatId));form.append("photo",new File([photo.buffer.slice(photo.byteOffset,photo.byteOffset+photo.byteLength) as ArrayBuffer],"katyusha-edited.png",{type:"image/png"}));form.append("caption",caption.slice(0,900));
  if(replyTo)form.append("reply_parameters",JSON.stringify({message_id:replyTo,allow_sending_without_reply:true}));
  const r=await fetch("https://api.telegram.org/bot"+env.BOT_TOKEN+"/sendPhoto",{method:"POST",body:form});
  if(!r.ok){console.warn("Telegram sendPhoto failed",r.status,(await r.text()).slice(0,400));return false;}
  return (await r.json() as any)?.ok===true;
}
