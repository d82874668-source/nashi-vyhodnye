export function isTaskIntent(text: string): boolean {
  const raw = text.trim().replace(/@\w+/g, "").replace(/\s+/g, " ");
  if (!raw || raw.length > 500) return false;
  if (/куда\s+(?:сходить|поехать)|чем\s+заняться|план\s+на\s+выходн|кафе|ресторан|кино|прогулк|свидани/i.test(raw)) return false;
  const left = "(?<![\\p{L}\\p{N}_])";
  const right = "(?![\\p{L}\\p{N}_])";
  const cue = new RegExp(left + "(?:нужно|надо|необходимо|не забудь|не забыть|напомни|поставь напоминание)" + right, "iu");
  if (cue.test(raw)) return true;
  const action = "(?:решить|оплатить|позвонить|перезвонить|записаться|купить|забрать|отвезти|отправить|проверить|сделать|встретиться|заняться|заехать|сходить|подать|оформить|узнать|обсудить|подготовить|принести|заказать|забронировать|помыть|починить|заплатить|получить|отнести|передать)";
  const day = "(?:сегодня|завтра|послезавтра|понедельник|понедельника|вторник|вторника|среда|среды|среду|четверг|четверга|пятница|пятницы|пятницу|суббота|субботы|субботу|воскресенье|воскресенья)";
  return new RegExp("^(?:(?:"+day+")\\\\s+|в\\\\s+(?:"+day+")\\\\s+)?"+action+"(?=\\\\s|$)", "iu").test(raw);
}

export function extractGroupTask(text: string): {title:string; dueAt:number}|null {
  const raw=text.trim().replace(/@\w+/g,"").replace(/\s+/g," ").trim();
  if(raw.length<8 || raw.length>500 || /[?？]\s*$/.test(raw)) return null;
  const left="(?<![\\p{L}\\p{N}_])";
  const right="(?![\\p{L}\\p{N}_])";
  const hasReminderCue=new RegExp(left+"(?:нужно|надо|необходимо|не забудь|не забыть|напомни|поставь напоминание)"+right,"iu").test(raw);
  const relativeRe=new RegExp(left+"(сегодня|завтра|послезавтра)"+right,"iu");
  const weekdayRe=new RegExp(left+"(?:в\\s+)?(воскресенье|воскресенья|понедельник|понедельника|вторник|вторника|среда|среды|среду|четверг|четверга|пятница|пятницы|пятницу|суббота|субботы|субботу)"+right,"iu");
  const datePrefixRemoved=raw
    .replace(relativeRe," ")
    .replace(weekdayRe," ")
    .replace(new RegExp(left+"(?:утром|днём|днем|вечером|после обеда)"+right,"giu")," ")
    .replace(new RegExp(left+"(?:нужно|надо|необходимо|не забудь|не забыть|напомни|поставь напоминание)"+right,"giu")," ")
    .replace(/^\s*(?:в|на)\s+/iu,"")
    .trim();
  const startsWithAction=new RegExp("^(?:пожалуйста\\s+)?[\\p{L}]+(?:ться|ть|ти|чь)(?=\\s|$)","iu").test(datePrefixRemoved);
  if(!hasReminderCue && !startsWithAction) return null;
  const parts=new Intl.DateTimeFormat("en-CA",{timeZone:"Asia/Baku",year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(new Date());
  const get=(t:string)=>Number(parts.find(x=>x.type===t)?.value||0);
  const target=new Date(Date.UTC(get("year"),get("month")-1,get("day")));
  const rel=raw.match(relativeRe);
  let matched=false;
  let wd: RegExpMatchArray|null=null;
  if(rel){
    const value=rel[1].toLowerCase();
    target.setUTCDate(target.getUTCDate()+(value==="завтра"?1:value==="послезавтра"?2:0));
    matched=true;
  } else {
    const days:Record<string,number>={воскресенье:0,воскресенья:0,понедельник:1,понедельника:1,вторник:2,вторника:2,среда:3,среды:3,среду:3,четверг:4,четверга:4,пятница:5,пятницы:5,пятницу:5,суббота:6,субботы:6,субботу:6};
    wd=raw.match(weekdayRe);
    if(wd){
      const delta=(days[wd[1].toLowerCase()]-target.getUTCDay()+7)%7;
      target.setUTCDate(target.getUTCDate()+delta);
      matched=true;
    }
  }
  if(!matched)return null;
  const timeRe=new RegExp(left+"(?:в|к)\\s*(\\d{1,2})(?::(\\d{2}))?"+right,"iu");
  const timeMatch=raw.match(timeRe);
  const hour=timeMatch?Number(timeMatch[1]):new RegExp(left+"вечером"+right,"iu").test(raw)?18:new RegExp(left+"(?:днём|днем|после обеда)"+right,"iu").test(raw)?14:10;
  const minute=timeMatch?Number(timeMatch[2]||0):0;
  if(hour>23||minute>59)return null;
  const title=raw
    .replace(relativeRe," ")
    .replace(weekdayRe," ")
    .replace(new RegExp(left+"(?:нужно|надо|необходимо|не забудь|не забыть|напомни|поставь напоминание|пожалуйста)"+right,"giu")," ")
    .replace(new RegExp(left+"(?:утром|днём|днем|вечером|после обеда)"+right,"giu")," ")
    .replace(timeRe," ")
    .replace(new RegExp(left+"(?:мне\\s+)?(?:будет\\s+)?удобно"+right,"giu")," ")
    .replace(/\s+/g," ")
    .replace(/^[\s,.:;—-]+|[\s,.:;—-]+$/g,"")
    .trim();
  if(title.length<4)return null;
  let dueAt=Math.floor(Date.UTC(target.getUTCFullYear(),target.getUTCMonth(),target.getUTCDate(),hour-4,minute,0)/1000);
  if(dueAt<=Math.floor(Date.now()/1000)){
    if(wd && target.getTime()===Date.UTC(get("year"),get("month")-1,get("day"))){
      target.setUTCDate(target.getUTCDate()+7);
      dueAt=Math.floor(Date.UTC(target.getUTCFullYear(),target.getUTCMonth(),target.getUTCDate(),hour-4,minute,0)/1000);
    } else return null;
  }
  return {title:title.charAt(0).toLocaleUpperCase("ru")+title.slice(1),dueAt};
}
