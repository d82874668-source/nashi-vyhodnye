import { extractGroupTask, isTaskIntent } from "./task-parser";
import { extractCouplePreference, extractImplicitCoupleSignal, normalizeImplicitSignalKey, extractCoupleHistoryEvent, samePlaceLabel, buildCoupleProfile, matchesPlaceReference } from "./couple-preferences";
import { extractPlaceReview } from "./place-review-parser";
import { v5Files } from "./v5-assets";
import { isDay, yearlyOccurrence } from "./date-utils";
import { verifyTelegramInitData } from "./telegram-auth";
import { parseTelegramUpdate } from "./telegram-webhook";
import { coupleDayStatus, isContextualGroupFollowup, isProactiveGroupConversation, isDirectGroupQuestion, isExcludedActivity } from "./couple-planning";
import { processTelegramPhoto, sendTelegramPhoto } from "./photo-assistant";
import { isRecipeIntent, recipeVisualLinks } from "./recipe-parser";
export interface Env { DB: D1Database; ASSETS: Fetcher; BOT_TOKEN: string; WEBHOOK_SECRET: string; BOT_USERNAME: string; WEBAPP_URL: string;
  DEV_MODE?: string; OPENAI_API_KEY?: string; OPENAI_BASE_URL?: string; OPENAI_MODEL?: string; PHOTO_VISION_MODEL?: string; PHOTO_EDIT_MODEL?: string; OPENROUTER_API_KEY?: string; TMDB_API_KEY?: string; TMDB_READ_ACCESS_TOKEN?: string; GROQ_API_KEY?: string; GOOGLE_OAUTH_TOKEN?: string; ADMIN_TG_IDS?: string }
class HttpErr extends Error { constructor(public status: number, m: string) { super(m); } }
const json = (d: unknown, s = 200) => new Response(JSON.stringify(d), { status: s, headers: { "Content-Type": "application/json" } });
const enc = new TextEncoder();
const AVATAR_B64 = "UklGRhIUAABXRUJQVlA4IAYUAACwSgCdASqgAKAAPrlMnUqnJKKhsZkNgOAXCWoAyQg+T+yvbj+tvE/ofhj7ePzIebH6d/7t6h/9w/qvXCehL0sX7oW21yO/ZeF/mD+l6GePvsz1I+8PHTvj4BbuO0C9yPtPgDapvh/2AO/J8O31H2A/1N6NmgH639g7pqekO6dv/3cqYYf25s+KY0aXj38OYH/iG3VMv3NaaFDpGk7ZiVky29cpt1yL2gDOpfd9MvyceP7A7DglTZZTannkzaQEPL3oPQRWUwEwsgxeziTC58HX+1QWVEC0VDxmGkDeGVcGTsZtrncZrxm+zkd74o1tMr/7Rhrf/tP7ANvpha9yhwd+6fyjgyzKQo3SqGHrIbPAV+RVtSSAmzaPvBw06/Nf0OH0Hxmo2JzBpRjYyU5oH4ZCf8j5J9miO9D44/bH5XSmgTQoMm735cdB3dSmDluW7fhoVsuQGuwDpF2KARJvHAC8FUFV/tqadkzdT6G+yDsvJ4CNJifPgLgDwxd8afockO64/46f8Q0WyMpAscuGqYYXlJvgkAJC6o6eP3R8OzNE9r5GOhpLNlTiFzL/3IzPAUGcVOfrCFfbzeNI6CeBF6LYCL/+2h824u9E+GnUxL32zZN+hDAWFoVuZmDMChO/mSY8onaJO46qejsMGg85q2ZjTZdPpYiVws4bzD/x8wGVc393kikIMgwTDwlT1hqS4utb7x1nvMiLw9ZSzCTq83WtJWOsXfUMGD8Afgt/JwQjAyYxZqOxKxhT77YHvxiBAVGYF2O7xCkWGZuK/CAkk4srphtVQ+OdouQ0K8jkcwAA/vyoACUX5XewRVCr9EJ2vNy8OeMx4/oSvAlsJWP20IpxN6GIetvSagMWiJ7znpgVjgqmM9kjv9UAnWWhPXNhYbnB4Tkjzx7nqv7M2FgAELmufxJfq6/dO68S/mu9Hyq4CiqML3elx69KZBl2Ufk/U4k0+9PygKpPBi3FcNLE3UcYqxQWxW47Y5ub3y+xKdEgyRM5qCFxOuI8VoNXvNkhjq8+Lh5C+lB/ErInBrmM8w8KSwbwSj7GGsX/bkwttdQakvlTzeiiqAW/0AeAxvpiEyiunOK+6WvwueNqGJVn9gCrx4DqpQxBuZkjVg3G4WWHE3W15RHeGmeclCTnN7KZRcG+p/Fv+VBfgD4JUYOpYwiLwfmvvCGKquks+NgQIGRQQNoQrJbeeW9y5eO53xZXHN1b7hTBt6Rco8AzrINlgwYWRqZxOZe3YUrvdbxdsX02OmXJsX3TOuCLgB/xIsaXujJSMPP4z5cB+x3DDiymsOnoqkThPHjbS4Lo4Uy9lCWVOV2h/XVzv2RYwMZFwSGDSt3msB66MUIxDs8Ekoym3kEQcAIP1OAsnhFvVhpToBSuW6RCcXuXEe8KcVTmfJzBaNxjuZXn6NU5dTM5r1lrX74myPdy1PItYZfny+GDJXrJkZW9WzuYWxQF4twyBmWOQHWSu0oJ36tb/zl2b2eHgajvYVdvdPdrMfmQgeODuqDQixjk0tZ5gTKv7W9fPyMRrj4S3IK33nHXn285xi52c2TvICsAprTGfwR1AtbmHjYyzO4LHYs4VpAA//BMV7B+yI1MCxDPyhkPcsaG7krFfrBnMhMWLFULDbIf+BQ25ikc+UrnyNyjbCOBRCIXeyhLE7nkbFleztrfJ8foUcTQLiUDDEr9Z+Cw2TKBl9Wmb2mHPg6LOufeENOfylMv+Q5z1hrbjMwFu+olWqvpqkAbo2Yr2WKVpZVuwqDTbOC7vDKhAq1a/4+dQWqq9bHWPlgY1LGO5wLAtaB1FLuA6vsPBhiAAoNTIOggsXTp/V67+VpVNq3+Uxuub/JO8CL8jLBE5R4eviLMcdYLzJwRzGVj8dtf0yN+r/IDIbukZtSFliX152yU08hRYeB6SXQF/hXqiKm1QiGiZTAz8AB1MfeDOoERWtC+LQ2Kg8QV01F2tj+Af6dUIc3uWewURy6+7MYW632o0UXhPXhHNeytl1FxQDCzrI34ZsqivWiKQPYE6hePr+M7vS/SDvk4b9SeP9Xi+9mniJy1chGHZix0W/ilXlZsM5NWEYHYeKqSsELTeLpgOrF+m+5nJd3bhHMUFzaVt9idonMGBN4QJd6zUiVCoDv0U0IaeTU8XupVoPcwfKx3GL9T4UdrN0vQt/Yq+vagPVM7eYyFebV36K7EVDdZWii4anUtuHqjyxJv7GqaIpG7Ad6s2ysjKgZoBAncqZmbgKFx2aw2MhXEQ8cOnBaofj/rxOIoUA8KexGsAv4SG+agG5G1WxgulebIxfi2MZThrR6bfpmkUPnORMJCID6uPVszUtlcOndOhhwreD2UR9eukI/r3+2Elzu839Slg/t6+ZotdagVhn47PSBS1/OyCEdFIkGSNtl07/rPPeBBoEe3qPnks+XP6HEuOB5eHQqsCc1tywofWRlOJxx1ZtzFziRTNTR40k84WW7MAhUYJwEwAnZ1IH3dHVnXiwuXijous5nrF/hV9B0WIFIExfhp9eTCSD1Gx9AbhpoFwH8GXyiB7BBL/KXEwgVEB1fXDWcjprR/wnZPi+G6pwf4SEz+iM36jaa9uvsL3vXtq7A9El1YPFtqk6seItH1vtEZ9AdjoSIqXlW+mAcMWVZ0dhR1974thVdhjX6OLzYT+rmFPVo4xKG9xUlleBGMj2ofJmDL4a//WoRG64qb4Iuf4ErH2mzy4BCTk8kpXEybu9y2IHHf4+GJnccijZibxkyfajLl1RFNo3dklkSYYs37GiUFTCoBQGuKK570y0yJNq7g4g2+QfywiJZYMSVe67sM1tl8xiBS1Ss9UcL7UIitVGuvCqncu1YSnTRm4IL4vzY8l1ecTCkpIDwLPxFHTM1cqa8ZhiAI9YMpbv8xyJH9ELZTpn8iS2chbQs+a7A2nk4AoczV2c05R7Mfd7G7bDrFRYbvDAYdMBQC2vGU01fhgmyzNEMXQu/QFiYK2++aASD04webKpffg0r/viI2aQNid7ICH0jTBvTp0BULSSYzc0WgrLpYgwDYvvS5O/ya+VrNN+cgQAZ5qRzzqeekpJskkEguUCzu7bpXTPKVS3oRXkYIO2QwHvYR8YHOOvR3tp3xZL1xx4BvG3YZOqTUC5r2Tn1pteI64/ClEyOb7CP1PhGnm5Su3HJEegns49VgR40JYK6d7H1RAHnuLHaQ1Ib9o0Vb7V3WbY4R6FI3lKRcVMLFy4Oqz2D3XzLPks97r+APVIgccNRM9l0CJSxWQQp33CZgy6LcfI+ZeUw6tQ4Rmj07pI7So7LTdXuRUXDk6CKEFJgDNUYRbEEeQdhtaPZC+RnDXwWzWiy+BKcbqWd9jJJsgq37DRCBmOIg+4AN59Y/DeviGy2SHJfFvMe/9hrQ3ohkuU8oQoo7PBud6SbJ7pCSYC9EsQlYltlis7NAFvh9bvkVJH0NM7eIWp5jvaTXrA7joQXWNDVsC49n0FDIkf7qPghWyziWHDJ9GBJNzNW/ZxgjiGVS5yx6P03QpsYoGzLhyx2Sv/kNtRpOSs053Ys1o/wkM27qdiPYsxZso5nX5+WLJXDV50NIlyOyMjOV3Fj0vY3cpUsbUHVrvJNoFC3A55nnJBRB/wDV0zUiyKLGRPjTBEgjTC/U66BHE0CrqdIRDADkL5haJEskP52IhFFZo+bXVG3QjKaOGhwqcqzAgzmwaSgbOjz3SOuiBaKMaf6EDBkCxGFnt4odFTr+qnKqEVSGEEvIFe0D9m8PRNzbeOcjf6cH2lwP01u9tLkeySJYRNsgyomcdMXY3OtehQprjHjKyOT7ucMKSoKrUjcacaYcuVLYHct0p2oKOGj+zN3kQgXrzW9PfuyRdWVQtQfOCWwwMOvSvz9BZNHYttmfUrZ7b6YVlAU+vYLRPSrn0yIbrnuo2W69MNqeG2dghX1oiKmeMPTFKi8mWwDFPMc8OOLwIyemsMWSTa0PBUEcDkPLZTpzSl3W2ffLakhXfz4ES9SeDnQYrCPg5VEuaSNbXvVTttmzs0iX6ayVZUqYIyaWDSh9AsTcaNMTWJRAPidKyeFiaOhtZtW4wIuLQvkbNfaV/rYPPoKqEsG4WDXy8xCzb/U2vkTBIrFcvJsFGH4nQzunYsfpRy1w5ZHQQj0+2A+Zk75oEfTx4jeguSXy2hIgl1k7QhEu5Q4PCx9j1cKTsof1OH8MRZkLwG0zvNd09HQkSuz+MTnF1WomAKGa5xHg9K+/+zxuuOOh2jmr2YQ1S/ab21CIuuAbIMwk4WyLn5szaX/FpTMSp2OD09zkowWTT/5LL/f+96CjhvouZ1kLHWjygCtJMV6QDfAQQLOm2nwZxxqstHjJN+lhG0s+hBLQ1t9wxcd2+FCSDgN4g931OM4pLTifOhGBJs7WSzGDnFnazT7m8XoXOJY3SvttkdeDoL8VHkdNzkQGvJbXeg8o90JejXsy/PwFhQuc4z84wYimvD+r+L9omUBBHsNaMOodYH6NX6p7LVPV4Evhwd6s01ESjhetzLkqvgPB245ae3bUhH+AjfCw3P9QnvOvaoSHcHZHKUUOrpa754HoD9xu6UxesxLjO4GuPiWr65+/vqIfcKvn2MTkk18hODXHo2KtvQ2JWO+cjtC9YdIGAqMASV3XOLFHBs/ZOieNRxmOrNEhXsZM9ZnxoJex1IDFD3p6ubLhdlmD4DqldDIdecrl60inD+w1b6YPgsEyzQS8lDxYJ0ezzgi+utWSM1UoS1XqXe5mIyxn+XQZsnHjhSAkSvPkbAYS7XDoEEr7o2vhI/+0o2FFwcf9go/eRWnccF2KgueBrLe95tj9Q2Xenajiaz1fZrEufV3VK+VTlyrWVtYzJxum8hgNa7ytu41Vxk+ZAtlYMRje6M7v1sZYgJhSPxsZKBLTHeVidrD0qNkX8EePjfqw+8idqByRzV3rANeb263tvUz9Wo+I9S4f+sGkj7F9DVD3DGCOUqfn5rRJjBOsJ541skhMxuQqsoauwZk+g9PQdTQD6JxNXs6deAtz6NWBg4rTTFvHbRUesuja937KDk1kzWWiTcrDOknA3BxPTaITb1Ljb77Wj7rzmIjWdkQIO579rNzLXNGjpFLxeMLy/IU6knsUpezxpGmSRTBeDFxgSmwQb2WdvqFHY6WzBGS/oY3aMzkm3NyidJJYtTz8Q8MOFnS94Nhaug9z/eCnZueptACsCdPdT2iwL6qqnLg5wCDNsk9dwIuQO8n05N2eWNC9s8TjTSOrz5EYgSrK2f7k/a0+Uere84F5ph39JKP5FEtv48TZO15AWcSQRfMMmLFqAQQDjDrp1MhFt3bDlTYOU2fzCUUlCQyyI9uTCydFCAaV+cfLvWqyB/xQC23bFp/J1SYABSBpCZMnzNFJebtKcFSkz6nOR/aY+slkhbD2EHvko9gFttoVIZhA7ehT1TfJ+ZlswyXOmrmS3NVczHKXNg3NzT3gz76eL6OJgwGFMvZGhtGb3e011z2m3Jj+8NLC2i36RerthE/f+O4QVk3t6mxSvartQCmx24Qb3vwtZdUiJoyuGOK6HEPNgidh6yUTKj/XGDsl8Tietgv88T0RYEvKK7tXB+WiFtVPacgWVTxiuJplpIMecHrBQlHpD8lV57Ahm/hFcaJRmezA874dttgLA9qMfcW3QAXxpakWSqpp3ie8k5Oo6up+ebXUHSHsnUTLm9W1QOiALCGviaLDlGQm2C8hpS5Bl+s/il4u6W9yICIIEHuJQR2Zx9iodTwQApSO1XPxtOBpqGfPCaqLbPxH8Gkf6K5lnPLtmPY9aRrY21im7YA/2selKmcuZT3ObzZr4wlhFLofwc13drqUijXhNf+V8KFXCCVzGRiPIXaJeEKa4XUPTvNCn8Z2NRP8jqxu30/ImtRNUL0jpY/llztLpxqFhDPPH4JkyKN79cEsIkufSd1rpX1PceYIWZGXPsY28wpPACI0cjsAV6PoRf1Plz/TjqSabxpASMABpWrQ4IF0RNhed6+FUv83ODsQ38zodR3/8Uisy/BijO1qqUgqGAP2oAv1iwBKOW65jRNR/qvoBEgGXInXee5qkH7zdlurk16QbeO/21DN+5+dyzG0X0U6f2Dk5S37rShAi6Fg3bqSPYINQHANCmz3zWGLuogZy9ZISP3Po9307hgupcoy0y7EFLftYDzoww4IU3NApAe6IkoNCgAjhbomyX4EFHJ+89XaDXoLAQEv3fW1NiqI/raqQ5Ddo1EopbPaFDt0q8V5x1DDC6yL+caVK5m+ocIhrXJcEd3FIBnO7moR4zg/jVLLzQzIXT+6kj7AlM77EAYJcQiYesiBdyHbXzfN6RroBGaV5cZTR6maonL/2GqZQFJ4pGxYcqJXYh0DA3jUaU/WKZvm97UZXVaIvpsfWapAnwPtYoCr8i6L/W/wulWg4TPYAYIX60Brg0lEFKtKUBkh+7tw/wmozcb2k9S0m/U0byxSwbgtET0CxWqaVePHRaPYfWsfwrwoJjj9nnCPd+ZBDdpupcsemt9s+Y0T/eyRUDrdDnWwVUpLwUGkmhZonoay9CpHx02HfrjdF+5ZwZx6Zt16nXYX2qlUZUjihCzA0+jlbB62TL45n1SF3/o3lHIO1J43litT4nea27uqnM88eGT1cGuWOrh6lV6bHDeIvFu6CHmAGo+id+VMZbZ4Raj4PiAPugmGMecTIiXmX0CdnwMF2FmvxTTWHanoftqGYKFH2wa2PMJS/wu/8hU4SIMA+ydoXJjp2neWcN93F1GqOrs/uhmMokyHIlybEUCoICbWGQdx5fqvNuizY79izwLZK+yvBaOm/KFMl1WI6xUimLgMNZuCuvLMa1GEAAAAAA==";
const AVATAR_BYTES = Uint8Array.from(atob(AVATAR_B64), c => c.charCodeAt(0));
async function hmac(key: Uint8Array<ArrayBuffer>, msg: string) {
  const k = await crypto.subtle.importKey("raw", key, { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return new Uint8Array<ArrayBuffer>(await crypto.subtle.sign("HMAC", k, enc.encode(msg)));
}
const hex = (b: Uint8Array) => [...b].map(x => x.toString(16).padStart(2, "0")).join("");

const dnum = (s: string) => Math.floor(Date.parse(s) / 864e5);
const iso = (n: number) => new Date(n * 864e5).toISOString().slice(0, 10);
const todayN = () => Math.floor(Date.now() / 864e5);
const str = (v: unknown, max: number, req = false) => { const s = typeof v === "string" ? v.trim() : ""; if ((req && !s) || s.length > max) throw new HttpErr(400, "Некорректные данные"); return s; };
const num = (v: unknown) => (typeof v === "number" && isFinite(v) ? v : null);
const validCoordinates = (place: any) => {
  const lat = num(place?.lat), lon = num(place?.lon);
  return lat !== null && lon !== null && lat >= -90 && lat <= 90 && lon >= -180 && lon <= 180;
};
const haversineKm = (a: any, b: any): number | null => {
  if (!validCoordinates(a) || !validCoordinates(b)) return null;
  const rad = (v: number) => v * Math.PI / 180;
  const dLat = rad(b.lat - a.lat), dLon = rad(b.lon - a.lon);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLon / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
};
function optimizeDayRoute(day: any, origin: any) {
  const source = Array.isArray(day.items) ? day.items : [];
  const slotRank = (value: unknown) => {
    const time = String(value || "").toLowerCase();
    return /утр/.test(time) ? 0 : /веч|ноч/.test(time) ? 2 : 1;
  };
  // Keep morning/day/evening slots intact: a bar or club must never be moved into daytime.
  const buckets = [0, 1, 2].map(rank => source.filter((item: any) => slotRank(item.time) === rank));
  const ordered: any[] = [];
  let current = validCoordinates(origin) ? origin : null;
  for (const bucket of buckets) {
    const remaining = [...bucket];
    while (remaining.length) {
      let bestIndex = -1, bestDistance: number | null = null;
      if (current) {
        for (let i = 0; i < remaining.length; i++) {
          const distance = haversineKm(current, remaining[i]);
          if (distance !== null && (bestDistance === null || distance < bestDistance)) {
            bestIndex = i;
            bestDistance = distance;
          }
        }
      }
      // If coordinates are missing, preserve the original relative order instead of guessing.
      if (bestIndex < 0) bestIndex = 0;
      const next = remaining.splice(bestIndex, 1)[0];
      ordered.push({ ...next, distanceFromPreviousKm: bestDistance === null ? null : Math.round(bestDistance * 10) / 10 });
      current = validCoordinates(next) ? next : null;
    }
  }
  return { ...day, items: ordered };
}


async function loadCityEvents(city: string, fromDay: string, throughDay: string): Promise<any[]> {
  if (!/баку|baku/i.test(city)) return [];
  const feeds = [
    { url: "https://events.az/en/search?city_id=c1fe587ab87e414762ed30161cfc18a5", name: "Events.az" },
    { url: "https://tickets.invitation.az/en?view=calendar", name: "Invitation.az" }
  ];
  const parseDate = (value: string) => {
    const m = value.match(/^(\d{1,2})[./-](\d{1,2})[./-](\d{4})$/);
    if (m) return m[3]+"-"+m[2].padStart(2,"0")+"-"+m[1].padStart(2,"0");
    const months: Record<string,string> = {january:"01",february:"02",march:"03",april:"04",may:"05",june:"06",july:"07",august:"08",september:"09",october:"10",november:"11",december:"12"};
    const en = value.match(/^(\d{1,2})\s+([a-z]+)\s+(\d{4})$/i) || value.match(/^([a-z]+)\s+(\d{1,2}),?\s+(\d{4})$/i);
    if (!en) return null;
    const day = /^\d/.test(en[1]) ? en[1] : en[2];
    const month = months[/^\d/.test(en[1]) ? en[2].toLowerCase() : en[1].toLowerCase()];
    return month ? en[3]+"-"+month+"-"+day.padStart(2,"0") : null;
  };
  const clean = (value: string) => value.replace(/<script[\s\S]*?<\/script>/gi," ").replace(/<style[\s\S]*?<\/style>/gi," ").replace(/<[^>]+>/g," ").replace(/&nbsp;|&#160;/gi," ").replace(/&amp;/gi,"&").replace(/&quot;/gi,'"').replace(/&#39;|&apos;/gi,"'").replace(/&lt;/gi,"<").replace(/&gt;/gi,">").replace(/\s+/g," ").trim();
  const results: any[] = [];
  for (const feed of feeds) {
    try {
      const response = await fetch(feed.url,{headers:{"Accept":"text/html","User-Agent":"Mozilla/5.0 (compatible; KatushaWeekendBot/1.0)"},signal:AbortSignal.timeout(7000)});
      if (!response.ok) continue;
      const html = await response.text();
      const anchors = [...html.matchAll(/<a\b[^>]*href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi)];
      for (const match of anchors) {
        const title = clean(match[2]);
        if (title.length < 5 || title.length > 180 || /^(home|all events|buy ticket|register|concert|theatre|exhibition|festival|kids|sports|menu|search|az|en|ru)$/i.test(title)) continue;
        const tail = clean(html.slice((match.index || 0) + match[0].length, (match.index || 0) + match[0].length + 1000));
        const combined = title + " " + tail;
        if (feed.name === "Invitation.az" && !/baku|bakı|baki/i.test(combined)) continue;
        const dates = [...combined.matchAll(/\b(\d{1,2}[./-]\d{1,2}[./-]\d{4}|\d{1,2}\s+(?:January|February|March|April|May|June|July|August|September|October|November|December)\s+\d{4}|(?:January|February|March|April|May|June|July|August|September|October|November|December)\s+\d{1,2},?\s+\d{4})\b/gi)].map(x=>parseDate(x[1])).filter(Boolean) as string[];
        if (!dates.length) continue;
        const start = dates[0], end = dates.length > 1 ? dates[1] : dates[0];
        if (end < fromDay || start > throughDay) continue;
        const href = match[1].startsWith("http") ? match[1] : new URL(match[1],feed.url).toString();
        const category = /concert|live|band|dj|music/i.test(combined) ? "Концерт" : /theatre|play| спектак/i.test(combined) ? "Театр" : /exhibition|gallery|музе/i.test(combined) ? "Выставка" : /festival/i.test(combined) ? "Фестиваль" : /masterclass|workshop/i.test(combined) ? "Мастер-класс" : /cinema|film|screening/i.test(combined) ? "Кино" : "Мероприятие";
         const location = tail.match(/(?:\d{1,2}[./-]\d{1,2}[./-]\d{4})\s*([^.!?]{3,100})/);
         const venueText = location ? location[1].trim().replace(/^[·–—-]+\s*/,"") : "";
         const venue = venueText && !/^\d{1,2}\b/.test(venueText) && !/^\d{1,2}\s+(?:January|February|March|April|May|June|July|August|September|October|November|December)\b/i.test(venueText) ? venueText : null;
         results.push({title,category,date:start,end_date:end,venue,url:href,source:feed.name});
      }
    } catch (error) { console.warn("City event feed unavailable",feed.name,error); }
  }
   const unique = new Map<string,any>();
   for (const event of results) {
     if (String(event.end_date || event.date) < fromDay || String(event.date) > throughDay) continue;
     const key = String(event.url || (event.title+"|"+event.date)).split("?")[0].toLocaleLowerCase("ru");
     const previous = unique.get(key);
     if (!previous || String(event.title).length > String(previous.title).length) unique.set(key,event);
   }
   return [...unique.values()].sort((a,b)=>a.date.localeCompare(b.date)).slice(0,30);
}

type KatyushaPlace = { id:number; title:string; description?:string|null; category:string; latitude:number; longitude:number; image?:string|null; region?:string|null; city?:string|null; address?:string|null; opening_hours?:string|null; website?:string|null; map_url?:string|null; status?:string; verification_status?:string; is_approx?:boolean };
let katyushaCatalogCache: { expiresAt:number; places:KatyushaPlace[] } | null = null;
async function loadKatyushaCatalog(): Promise<KatyushaPlace[]> {
  if (katyushaCatalogCache && katyushaCatalogCache.expiresAt > Date.now()) return katyushaCatalogCache.places;
  const response = await fetch("https://raw.githubusercontent.com/d82874668-source/katyusha-walks1/main/assets/data/catalog.json", { headers: { "Accept":"application/json" }, signal: AbortSignal.timeout(9000) });
  if (!response.ok) throw new Error("Katyusha catalog unavailable");
  const payload = await response.json() as { places?: KatyushaPlace[] };
  const places = Array.isArray(payload.places) ? payload.places.filter(p => p && p.status !== "inactive" && typeof p.title === "string" && Number.isFinite(p.latitude) && Number.isFinite(p.longitude)) : [];
  if (!places.length) throw new Error("Katyusha catalog is empty");
  katyushaCatalogCache = { expiresAt: Date.now() + 10 * 60 * 1000, places };
  return places;
}
function katyushaAppCategory(category: string): string {
  const c = String(category || "").toLowerCase();
  if (["spa","bath","thermal"].includes(c)) return "spa";
  if (["restaurant","cafe","foodcourt"].includes(c)) return c === "foodcourt" ? "restaurant" : c;
  if (["park","garden","botanical_garden","nature","embankment","square","zoo","petting_zoo","animal_farm","farm","capybara_farm","llama_farm","alpaca_farm","viewpoint"].includes(c)) return ["garden","botanical_garden","nature","embankment","square"].includes(c) ? "park" : ["petting_zoo","animal_farm","farm","capybara_farm","llama_farm","alpaca_farm"].includes(c) ? "zoo" : c;
  if (["museum","attraction","monument","historic","city","cultural_space","theatre"].includes(c)) return c === "theatre" ? "theatre" : c === "museum" ? "museum" : "attraction";
  if (["gaming","esports","vr","entertainment"].includes(c)) return "pc_club";
  if (["hookah","lounge"].includes(c)) return "hookah_lounge";
  if (["nightclub"].includes(c)) return "nightclub";
  if (["mall","market","shop"].includes(c)) return "shopping_mall";
  if (["aquapark"].includes(c)) return "aquapark";
  if (["trips","recreation","resort","sea","boat"].includes(c)) return "adventure_park";
  return c;
}
function cityMatchesCatalog(placeCity: string, pairCity: string): boolean {
  const norm = (v:string) => v.toLocaleLowerCase("ru").replace(/ё/g,"е").replace(/[.,]/g,"").trim();
  const a=norm(placeCity), b=norm(pairCity);
  if (!a || !b) return false;
  const aliases: Record<string,string[]> = { "баку":["baku"], "екатеринбург":["екб","yekaterinburg"], "санкт-петербург":["спб","петербург","saint petersburg"], "нижний тагил":["nizhny tagil"], "сумгаит":["sumqayit","sumgait","sumgayit"] };
  return a===b || (aliases[b]||[]).some(x=>a===norm(x)) || (aliases[a]||[]).some(x=>b===norm(x));
}

async function auth(req: Request, env: Env) {
  const init = req.headers.get("X-Init-Data") || "", dev = req.headers.get("X-Dev-User") || "";
  let u: { id: number; first_name?: string };
  if (env.BOT_TOKEN && init) {
    try {
      u = await verifyTelegramInitData(init, env.BOT_TOKEN);
    } catch (error) {
      const message = error instanceof Error ? error.message : "";
      if (message === "Expired Telegram session") throw new HttpErr(401, "Сессия устарела, откройте приложение заново");
      if (message === "Invalid Telegram signature") throw new HttpErr(401, "Неверная подпись Telegram");
      throw new HttpErr(401, "Некорректные данные Telegram");
    }
  } else if (env.DEV_MODE === "1" && /^\\d+$/.test(dev) && Number.isSafeInteger(Number(dev)) && Number(dev) > 0) {
    u = { id: Number(dev), first_name: "Пользователь " + dev };
  } else throw new HttpErr(401, "Нужна авторизация через Telegram");
  await env.DB.prepare("INSERT OR IGNORE INTO users(tg_id,name) VALUES(?,?)").bind(u.id, u.first_name || "").run();
  return (await env.DB.prepare("SELECT * FROM users WHERE tg_id=?").bind(u.id).first()) as any;
}
const pairOf = (u: any): number => { if (!u.pair_id) throw new HttpErr(409, "Сначала создайте пару или примите приглашение"); return u.pair_id; };


const DEFAULT_ADMIN_CONFIG = {
  criteria: { radius: 25000, maxCategories: 8, maxPlaces: 5,
    categories: {
      active: ["pc_club","ice_rink","karting","quad_bikes","bowling","billiards","arcade","laser_tag","trampoline_park","climbing","paintball","horse_riding","ski_slope","ski_resort","bar","pub","nightclub","hookah_lounge"],
      romantic: ["zoo","aquarium","horse_riding","restaurant","cafe","park","spa","spa_center","bathhouse","massage","wine_bar","museum","mini_golf","bowling","billiards"],
      calm: ["cinema","billiards","spa","spa_center","sauna","bathhouse","massage","pottery","aquarium","zoo","museum","pc_club","wine_bar"],
      default: ["zoo","aquarium","pc_club","ice_rink","quad_bikes","horse_riding","trampoline_park","adventure_park","theme_park","ski_slope","ski_resort","karting","bowling","billiards","mini_golf","spa_center","bathhouse","bar","pub","nightclub","wine_bar","cafe"]
    } },
  ai: { enabled: true, provider: "auto", openrouterModel: "openai/gpt-4o-mini", groqModel: "llama-3.3-70b-versatile", googleModel: "gemini-2.5-flash", temperature: 0.2, systemPrompt: "" }
};
function adminAllowed(u: any, env: Env) { return (env.ADMIN_TG_IDS || "").split(",").map(x => x.trim()).filter(Boolean).includes(String(u.tg_id)); }
async function logAdminSearch(db: D1Database, event: { pairId?: number; tgId?: number; kind: string; category?: string; city?: string; count?: number; source?: string; ok?: boolean; error?: string }) {
  try {
    await db.prepare("INSERT INTO admin_search_log(pair_id,tg_id,kind,category,city,result_count,source,ok,error) VALUES(?,?,?,?,?,?,?,?,?)")
      .bind(event.pairId ?? null, event.tgId ?? null, event.kind, event.category ?? null, event.city ?? null, event.count ?? 0, event.source ?? null, event.ok === false ? 0 : 1, event.error ? String(event.error).slice(0, 180) : null).run();
  } catch (e) { console.warn("Admin analytics log failed", e); }
}
async function readAdminConfig(db: D1Database) {
  await db.prepare("CREATE TABLE IF NOT EXISTS app_settings (key TEXT PRIMARY KEY, value TEXT NOT NULL)").run();
  const row: any = await db.prepare("SELECT value FROM app_settings WHERE key='admin_config'").first();
  if (!row) return structuredClone(DEFAULT_ADMIN_CONFIG);
  try {
    const saved = JSON.parse(row.value), sc = saved.criteria || {}, savedCats = sc.categories || {};
    const categories = Object.fromEntries(Object.entries(DEFAULT_ADMIN_CONFIG.criteria.categories).map(([key, defaults]) => [key, [...new Set([...(Array.isArray(savedCats[key]) ? savedCats[key] : []), ...(defaults as string[])])].filter(x => !!CATS[x])]));
    return { criteria: { ...DEFAULT_ADMIN_CONFIG.criteria, ...sc, maxCategories: Math.max(6, Math.min(8, Number(sc.maxCategories) || 8)), categories }, ai: { ...DEFAULT_ADMIN_CONFIG.ai, ...(saved.ai || {}) } };
  } catch { return structuredClone(DEFAULT_ADMIN_CONFIG); }
}

const CATS: Record<string, string> = {
  bowling: '["leisure"="bowling_alley"]', billiards: '["sport"="billiards"]', cinema: '["amenity"="cinema"]', karaoke: '["amenity"="karaoke_box"]',
  karting: '["sport"="karting"]', pc_club: '["amenity"="internet_cafe"]|["leisure"="internet_cafe"]', spa: '["leisure"="spa"]|["amenity"="spa"]', ice_rink: '["leisure"="ice_rink"]',
  restaurant: '["amenity"="restaurant"]', cafe: '["amenity"="cafe"]', paintball: '["sport"="paintball"]', mini_golf: '["leisure"="miniature_golf"]',
  water_park: '["leisure"="water_park"]', park: '["leisure"="park"]', tennis: '["sport"="tennis"]', table_tennis: '["sport"="table_tennis"]',
  pottery: '["craft"="pottery"]', arcade: '["leisure"="amusement_arcade"]', quad_bikes: '["sport"="quad"]',
  zoo: '["tourism"="zoo"]', aquarium: '["tourism"="aquarium"]', ski_slope: '["piste:type"="downhill"]', ski_resort: '["landuse"="winter_sports"]',
  horse_riding: '["leisure"="horse_riding"]', climbing: '["sport"="climbing"]', ropes_course: '["leisure"="ropes_course"]',
  trampoline_park: '["leisure"="trampoline_park"]', laser_tag: '["sport"="laser_tag"]',
  adventure_park: '["leisure"="adventure_park"]', theme_park: '["tourism"="theme_park"]', museum: '["tourism"="museum"]',
  indoor_playground: '["leisure"="indoor_play"]', spa_center: '["leisure"="spa"]|["amenity"="spa"]', sauna: '["leisure"="sauna"]|["amenity"="sauna"]',
  bathhouse: '["amenity"="public_bath"]|["building"="public_bath"]', massage: '["shop"="massage"]|["healthcare"="massage"]', bar: '["amenity"="bar"]',
  pub: '["amenity"="pub"]', nightclub: '["amenity"="nightclub"]', wine_bar: '["amenity"="bar"][\"bar\"=\"wine\"]',
  hookah_lounge: '["amenity"="hookah"]', brewery: '["craft"="brewery"]'
};

const tripTimezone = (city: string) => /екатеринбург|yekaterinburg/i.test(city) ? "Asia/Yekaterinburg" : "Asia/Baku";
async function applyScheduledPairLocations(env: Env) {
  await env.DB.prepare(`CREATE TABLE IF NOT EXISTS pair_location_trips (
    pair_id INTEGER PRIMARY KEY, original_city TEXT NOT NULL, original_lat REAL, original_lon REAL,
    trip_city TEXT NOT NULL, trip_lat REAL NOT NULL, trip_lon REAL NOT NULL,
    start_date TEXT NOT NULL, end_date TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'scheduled'
  )`).run();
  const trips:any[]=(await env.DB.prepare("SELECT * FROM pair_location_trips WHERE status IN ('scheduled','active')").all()).results;
  for (const trip of trips) {
    const tz=tripTimezone(String(trip.trip_city||""));
    const parts=new Intl.DateTimeFormat("en-CA",{timeZone:tz,year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(new Date());
    const part=(name:string)=>parts.find(x=>x.type===name)?.value||"00";
    const today=part("year")+"-"+part("month")+"-"+part("day");
    if (today >= String(trip.start_date) && today <= String(trip.end_date)) {
      if (trip.status !== "active") {
        await env.DB.prepare("UPDATE pairs SET city=?,lat=?,lon=? WHERE id=?").bind(trip.trip_city,trip.trip_lat,trip.trip_lon,trip.pair_id).run();
        await env.DB.prepare("UPDATE pair_location_trips SET status='active' WHERE pair_id=?").bind(trip.pair_id).run();
      }
    } else if (today > String(trip.end_date)) {
      await env.DB.prepare("UPDATE pairs SET city=?,lat=?,lon=? WHERE id=?").bind(trip.original_city,trip.original_lat,trip.original_lon,trip.pair_id).run();
      await env.DB.prepare("UPDATE pair_location_trips SET status='restored' WHERE pair_id=?").bind(trip.pair_id).run();
    }
  }
}

async function weather(lat: number, lon: number) {
  const params = new URLSearchParams({
    latitude: String(lat), longitude: String(lon), timezone: "auto", forecast_days: "7",
    current: "temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,weather_code,wind_speed_10m,wind_gusts_10m",
    daily: "weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,precipitation_sum,wind_speed_10m_max,sunrise,sunset,uv_index_max",
    hourly: "temperature_2m,apparent_temperature,precipitation_probability,precipitation,weather_code,wind_speed_10m"
  });
  const r = await fetch("https://api.open-meteo.com/v1/forecast?" + params.toString(), { headers: { "Accept": "application/json" }, signal: AbortSignal.timeout(10000) });
  if (!r.ok) throw new HttpErr(502, "Не удалось получить прогноз погоды, попробуйте позже");
  return (await r.json()) as any;
}
function weatherDescription(code: number): string {
  if (code === 0) return "ясно";
  if (code === 1) return "преимущественно ясно";
  if (code === 2) return "переменная облачность";
  if (code === 3) return "пасмурно";
  if (code === 45 || code === 48) return "туман";
  if (code >= 51 && code <= 57) return "морось";
  if (code === 61) return "небольшой дождь";
  if (code === 63) return "дождь";
  if (code === 65) return "сильный дождь";
  if (code === 66 || code === 67) return "ледяной дождь";
  if (code >= 71 && code <= 77) return "снег";
  if (code >= 80 && code <= 82) return "ливень";
  if (code === 85 || code === 86) return "снегопад";
  if (code >= 95) return "гроза";
  return "облачно";
}
async function places(cat: string, lat: number, lon: number, radius = 15000, limit = 50) {
  if (!CATS[cat]) throw new HttpErr(400, "Неизвестная категория");
  const safeRadius = Math.max(1000, Math.min(50000, radius));
  const safeLimit = Math.max(1, Math.min(100, limit));
  // A venue may be mapped with different valid OSM tags. Query all aliases in one bounded union.
  const selectors = CATS[cat].split("|").map(x => x.trim()).filter(Boolean);
  const statements = selectors.map(selector => `nwr${selector}(around:${safeRadius},${lat},${lon});`).join("");
  const q = `[out:json][timeout:20];${selectors.length > 1 ? `(${statements});` : statements}out center ${safeLimit};`;
  // Keep discovery bounded: two independent mirrors, short timeout, no long serial retries.
  const endpoints = [
    "https://overpass.private.coffee/api/interpreter",
    "https://ovp.dresel.systems/api-as/interpreter"
  ];
  let elements: any[] = [];
  const seenElements = new Set<string>();
  // A small result from one mirror is useful; retry only once to keep the planner responsive.
  const targetCount = Math.min(3, safeLimit);
  for (const endpoint of endpoints) {
    try {
      const r = await fetch(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/x-www-form-urlencoded;charset=UTF-8",
          "Accept": "application/json",
          "User-Agent": "NashiVyhodnye/1.0",
          "Referer": "https://nashi-vyhodnye.d82874668.workers.dev/"
        },
        body: new URLSearchParams({ data: q }),
        signal: AbortSignal.timeout(5500)
      });
      if (!r.ok) continue;
      const data = await r.json() as any;
      if (!Array.isArray(data.elements)) continue;
      for (const element of data.elements) {
        const key = String(element.type || "object") + "/" + String(element.id ?? JSON.stringify(element));
        if (seenElements.has(key)) continue;
        seenElements.add(key);
        elements.push(element);
      }
      if (elements.length >= targetCount) break;
    } catch { /* try the next independent Overpass instance */ }
  }
  return elements.flatMap((e: any) => {
    const t = e.tags || {}, la = e.lat ?? e.center?.lat, lo = e.lon ?? e.center?.lon; if (!t.name || la == null || lo == null) return [];
    return [{ name: t.name, address: [t["addr:street"], t["addr:housenumber"]].filter(Boolean).join(" ") || "Нет данных", lat: la, lon: lo, category: cat, hours: t.opening_hours || "Нет данных", fee: t.fee === "no" ? "бесплатно" : t.fee === "yes" ? "платно, цена не указана" : t.charge || null, website: t.website || t["contact:website"] || null, map: `https://www.openstreetmap.org/${e.type}/${e.id}` }];
  });
}

// Refresh catalogue entries against live OpenStreetMap data before recommending them.
// A failed or ambiguous lookup never overwrites the catalogue's existing information.
const livePlaceCache = new Map<string, { expiresAt: number; data: any | null }>();
const normalizeLiveName = (value: unknown) => String(value || "")
  .toLocaleLowerCase("ru").replace(/ё/g, "е")
  .replace(/[«»"'.,!?()]/g, "").replace(/\\s+/g, " ").trim();
async function verifyPlaceLive(place: any): Promise<any> {
  if (!validCoordinates({ lat: place?.lat, lon: place?.lon }) || !place?.name) return place;
  const key = normalizeLiveName(place.name);
  const cached = livePlaceCache.get(key);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.data ? { ...place, ...cached.data } : { ...place, live_check: "not_found" };
  }
  const query = `[out:json][timeout:8];nwr(around:250,${Number(place.lat)},${Number(place.lon)})["name"];out center 30;`;
  const endpoints = [
    "https://overpass.private.coffee/api/interpreter",
    "https://ovp.dresel.systems/api-as/interpreter"
  ];
  for (const endpoint of endpoints) {
    try {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded;charset=UTF-8", "Accept": "application/json", "User-Agent": "NashiVyhodnye/1.0" },
        body: new URLSearchParams({ data: query }),
        signal: AbortSignal.timeout(4500)
      });
      if (!response.ok) continue;
      const payload: any = await response.json();
      const candidates = (Array.isArray(payload.elements) ? payload.elements : [])
        .map((element: any) => ({ element, tags: element.tags || {} }))
        .filter((entry: any) => {
          const liveName = normalizeLiveName(entry.tags.name);
          return liveName && (liveName === key || liveName.includes(key) || key.includes(liveName));
        });
      if (candidates.length !== 1) continue;
      const { element, tags } = candidates[0];
      const liveAddress = [tags["addr:street"], tags["addr:housenumber"], tags["addr:city"]].filter(Boolean).join(", ");
      const refreshed: any = {
        live_check: "matched",
        live_checked_at: new Date().toISOString(),
        live_source: "OpenStreetMap",
        live_map: `https://www.openstreetmap.org/${element.type}/${element.id}`
      };
      if (tags.opening_hours) refreshed.hours = tags.opening_hours;
      if (liveAddress) refreshed.address = liveAddress;
      const website = tags.website || tags["contact:website"];
      if (website && /^https?:\/\//i.test(website)) refreshed.website = website;
      if (tags.fee === "no") refreshed.fee = "Бесплатно";
      else if (tags.fee === "yes") refreshed.fee = tags.charge || "Платно, цена не указана";
      else if (tags.charge) refreshed.fee = tags.charge;
      livePlaceCache.set(key, { expiresAt: Date.now() + 15 * 60 * 1000, data: refreshed });
      return { ...place, ...refreshed };
    } catch { /* try the second public Overpass mirror */ }
  }
  livePlaceCache.set(key, { expiresAt: Date.now() + 5 * 60 * 1000, data: null });
  return { ...place, live_check: "not_found" };
}

const mood = (t: number, rain: number, wind: number): [string, string[]] =>
  wind >= 40 ? ["ветер", ["bowling","cinema","karaoke","spa","spa_center","sauna","bathhouse","massage","bar","pub","nightclub","pc_club","arcade","indoor_playground"]]
  : rain >= 50 ? ["дождь", ["cinema","billiards","bowling","karaoke","pc_club","aquarium","trampoline_park","spa_center","bathhouse","sauna","massage","bar","pub","nightclub"]]
  : t <= 5 ? ["холодно", ["ice_rink","ski_slope","ski_resort","spa_center","bathhouse","sauna","massage","spa","restaurant","pottery","cinema","pc_club","bar","pub"]]
  : ["хорошо", ["zoo","aquarium","quad_bikes","horse_riding","adventure_park","theme_park","park","karting","mini_golf","spa_center","bathhouse","bar","pub","nightclub","wine_bar","cafe"]];

async function status(env: Env, pid: number, start: string, days: number[]) {
  const ov = new Map<string, string>(); (await env.DB.prepare("SELECT day,kind FROM overrides WHERE pair_id=?").bind(pid).all()).results.forEach((r: any) => ov.set(r.day, r.kind));
  return days.map(n => ({ day: iso(n), status: coupleDayStatus(n, dnum(start), ov.get(iso(n))) }));
}

async function api(req: Request, env: Env, path: string): Promise<Response> {
  const u = await auth(req, env), m = req.method, db = env.DB;
  await applyScheduledPairLocations(env);
  const body: any = m === "GET" || m === "DELETE" ? {} : await req.json().catch(() => ({}));
  const coords = async () => { const p: any = await db.prepare("SELECT lat,lon,city FROM pairs WHERE id=?").bind(pairOf(u)).first(); if (!p) throw new HttpErr(404, "Общее пространство не найдено"); if (p.lat != null && p.lon != null) return p as { lat: number; lon: number }; const city = String(p.city || "").trim().toLocaleLowerCase("ru"); const centers: Record<string,{lat:number;lon:number}> = { "баку": {lat:40.4093,lon:49.8671}, "baku": {lat:40.4093,lon:49.8671} }; const fallback = centers[city]; if (fallback) return fallback; throw new HttpErr(400, "Укажите местоположение в профиле — оно нужно для погоды и поиска мест"); };
  let g: RegExpMatchArray | null;

  if (path.startsWith("/admin/")) {
    if (!adminAllowed(u, env)) throw new HttpErr(403, "Нет доступа к панели администратора");
    if (m === "GET" && path === "/admin/config") {
      const config = await readAdminConfig(db);
      const pair = u.pair_id ? await db.prepare("SELECT id,city,start_date,lat,lon FROM pairs WHERE id=?").bind(u.pair_id).first() : null;
      const stats = await db.prepare("SELECT (SELECT COUNT(*) FROM users) users,(SELECT COUNT(*) FROM pairs) pairs,(SELECT COUNT(*) FROM plans) plans").first();
      return json({ config, pair, stats, providers: { openrouter: !!env.OPENROUTER_API_KEY, groq: !!env.GROQ_API_KEY, google: !!env.GOOGLE_OAUTH_TOKEN } });
    }
    if (m === "GET" && path === "/admin/places") {
      const q = new URL(req.url).searchParams, term = (q.get("q") || "").trim().slice(0, 80);
      const rows = term
        ? (await db.prepare("SELECT * FROM admin_places WHERE name LIKE ? OR city LIKE ? OR category LIKE ? ORDER BY active DESC,updated_at DESC LIMIT 150").bind("%"+term+"%","%"+term+"%","%"+term+"%").all()).results
        : (await db.prepare("SELECT * FROM admin_places ORDER BY active DESC,updated_at DESC LIMIT 150").all()).results;
      return json(rows);
    }
    if (m === "POST" && path === "/admin/places") {
      const name = str(body.name, 120, true), category = str(body.category, 40, true), city = str(body.city, 80, true);
      const lat = num(body.lat), lon = num(body.lon);
      if (!CATS[category]) throw new HttpErr(400, "Выберите категорию из списка");
      if (lat == null || lon == null || lat < -90 || lat > 90 || lon < -180 || lon > 180) throw new HttpErr(400, "Укажите корректные координаты");
      const r = await db.prepare("INSERT INTO admin_places(name,category,city,address,lat,lon,description,website,image_url,active) VALUES(?,?,?,?,?,?,?,?,?,?)")
        .bind(name,category,city,str(body.address,180),lat,lon,str(body.description,500),str(body.website,240),str(body.image_url,500),body.active === false ? 0 : 1).run();
      return json({ ok: true, id: r.meta.last_row_id });
    }
    if (m === "PUT" && (g = path.match(/^\/admin\/places\/(\d+)$/))) {
      const id = Number(g[1]), name = str(body.name,120,true), category = str(body.category,40,true), city = str(body.city,80,true);
      const lat = num(body.lat), lon = num(body.lon);
      if (!CATS[category]) throw new HttpErr(400, "Выберите категорию из списка");
      if (lat == null || lon == null || lat < -90 || lat > 90 || lon < -180 || lon > 180) throw new HttpErr(400, "Укажите корректные координаты");
      const r = await db.prepare("UPDATE admin_places SET name=?,category=?,city=?,address=?,lat=?,lon=?,description=?,website=?,image_url=?,active=?,updated_at=datetime('now') WHERE id=?")
        .bind(name,category,city,str(body.address,180),lat,lon,str(body.description,500),str(body.website,240),str(body.image_url,500),body.active === false ? 0 : 1,id).run();
      if (!r.meta.changes) throw new HttpErr(404,"Место не найдено");
      return json({ ok: true });
    }
    if (m === "DELETE" && (g = path.match(/^\/admin\/places\/(\d+)$/))) {
      const r = await db.prepare("UPDATE admin_places SET active=0,updated_at=datetime('now') WHERE id=?").bind(Number(g[1])).run();
      if (!r.meta.changes) throw new HttpErr(404,"Место не найдено");
      return json({ ok: true });
    }
    if (m === "GET" && path === "/admin/overview") {
      const totals: any = await db.prepare("SELECT (SELECT COUNT(*) FROM users) users,(SELECT COUNT(*) FROM pairs) pairs,(SELECT COUNT(*) FROM plans) plans,(SELECT COUNT(*) FROM plans WHERE day>=date('now','-30 day')) plans30,(SELECT COUNT(*) FROM admin_search_log WHERE created_at>=datetime('now','-7 day')) searches7,(SELECT COUNT(*) FROM admin_search_log WHERE created_at>=datetime('now','-7 day') AND ok=0) errors7").first();
      const cities: any[] = (await db.prepare("SELECT COALESCE(NULLIF(TRIM(city),''),'Не указан') city,COUNT(*) pairs FROM pairs GROUP BY city ORDER BY pairs DESC,city LIMIT 12").all()).results;
      const categories: any[] = (await db.prepare("SELECT COALESCE(NULLIF(category,''),'не указана') category,COUNT(*) searches,SUM(result_count) places, SUM(CASE WHEN ok=0 THEN 1 ELSE 0 END) errors FROM admin_search_log WHERE created_at>=datetime('now','-7 day') GROUP BY category ORDER BY searches DESC LIMIT 10").all()).results;
      const recent: any[] = (await db.prepare("SELECT kind,category,city,result_count,source,ok,error,created_at FROM admin_search_log ORDER BY id DESC LIMIT 12").all()).results;
      const pairs: any[] = (await db.prepare("SELECT p.id,p.city,p.lat,p.lon,COUNT(u.tg_id) members FROM pairs p LEFT JOIN users u ON u.pair_id=p.id GROUP BY p.id ORDER BY p.id DESC LIMIT 50").all()).results;
      let active7 = 0;
      try { const a: any = await db.prepare("SELECT COUNT(DISTINCT tg_id) n FROM user_presence WHERE last_seen>=?").bind(Date.now()-7*86400000).first(); active7 = Number(a?.n || 0); } catch {}
      return json({ totals: { ...totals, active7 }, cities, categories, recent, pairs });
    }
    if (m === "PUT" && path === "/admin/config") {
      const current = await readAdminConfig(db);
      const incoming = body.config || {};
      const c = incoming.criteria || {}, a = incoming.ai || {};
      const validCats = (v: any, fallback: string[]) => Array.isArray(v) ? v.filter((x: any) => typeof x === "string" && !!CATS[x]).slice(0, 12) : fallback;
      const config = {
        criteria: {
          radius: Math.max(1000, Math.min(50000, Number(c.radius) || current.criteria.radius)),
          maxCategories: Math.max(1, Math.min(8, Number(c.maxCategories) || current.criteria.maxCategories)),
          maxPlaces: Math.max(1, Math.min(15, Number(c.maxPlaces) || current.criteria.maxPlaces)),
          categories: {
            active: validCats(c.categories?.active, current.criteria.categories.active),
            romantic: validCats(c.categories?.romantic, current.criteria.categories.romantic),
            calm: validCats(c.categories?.calm, current.criteria.categories.calm),
            default: validCats(c.categories?.default, current.criteria.categories.default)
          }
        },
        ai: {
          enabled: a.enabled !== false,
          provider: ["auto","openrouter","groq","google"].includes(a.provider) ? a.provider : "auto",
          openrouterModel: str(a.openrouterModel, 120) || current.ai.openrouterModel,
          groqModel: str(a.groqModel, 120) || current.ai.groqModel,
          googleModel: str(a.googleModel, 120) || current.ai.googleModel,
          temperature: Math.max(0, Math.min(1, Number(a.temperature ?? current.ai.temperature))),
          systemPrompt: str(a.systemPrompt, 6000)
        }
      };
      await db.prepare("INSERT INTO app_settings(key,value) VALUES('admin_config',?) ON CONFLICT(key) DO UPDATE SET value=excluded.value").bind(JSON.stringify(config)).run();
      if (body.pair && u.pair_id) {
        const city = str(body.pair.city, 80);
        const lat = num(body.pair.lat), lon = num(body.pair.lon);
        await db.prepare("UPDATE pairs SET city=?,lat=?,lon=? WHERE id=?").bind(city, lat, lon, u.pair_id).run();
      }
      return json({ ok: true, config });
    }
    if (m === "PUT" && (g = path.match(/^\/admin\/cities\/(\d+)$/))) {
      const city = str(body.city, 80, true), lat = body.lat === null || body.lat === "" ? null : num(body.lat), lon = body.lon === null || body.lon === "" ? null : num(body.lon);
      if ((lat === null) !== (lon === null) || (lat !== null && (lat < -90 || lat > 90)) || (lon !== null && (lon < -180 || lon > 180))) throw new HttpErr(400, "Проверьте координаты: широта от −90 до 90, долгота от −180 до 180");
      const result = await db.prepare("UPDATE pairs SET city=?,lat=?,lon=? WHERE id=?").bind(city, lat, lon, Number(g[1])).run();
      if (!result.meta.changes) throw new HttpErr(404, "Пара не найдена");
      return json({ ok: true });
    }
    throw new HttpErr(404, "Раздел администратора не найден");
  }

  if (path === "/presence" && m === "GET") {
    const pid = pairOf(u), now = Date.now();
    await db.prepare("CREATE TABLE IF NOT EXISTS user_presence (tg_id INTEGER PRIMARY KEY, pair_id INTEGER NOT NULL, last_seen INTEGER NOT NULL)").run();
    await db.prepare("INSERT INTO user_presence(tg_id,pair_id,last_seen) VALUES(?,?,?) ON CONFLICT(tg_id) DO UPDATE SET pair_id=excluded.pair_id,last_seen=excluded.last_seen").bind(u.tg_id,pid,now).run();
    const members: any[] = (await db.prepare("SELECT u.tg_id,u.name,p.last_seen FROM users u LEFT JOIN user_presence p ON p.tg_id=u.tg_id AND p.pair_id=u.pair_id WHERE u.pair_id=? ORDER BY u.tg_id").bind(pid).all()).results;
    return json({ members: members.map(x => ({ tg_id:x.tg_id,name:x.name,last_seen:x.last_seen,online:x.last_seen!=null && now-Number(x.last_seen)<=45000 })) });
  }
  if (m === "GET" && path === "/me") {
    let pair: any = null;
    if (u.pair_id) { pair = await db.prepare("SELECT * FROM pairs WHERE id=?").bind(u.pair_id).first(); pair.members = (await db.prepare("SELECT tg_id,name FROM users WHERE pair_id=?").bind(u.pair_id).all()).results; }
    return json({ user: u, pair, bot: env.BOT_USERNAME });
  }
  if (m === "PUT" && path === "/relationship-start-date") {
    const startDate = body.start_date === null || body.start_date === "" ? null : String(body.start_date);
    if (startDate !== null && !isDay(startDate)) throw new HttpErr(400, "Укажите корректную дату начала отношений");
    await db.prepare("UPDATE pairs SET relationship_start_date=? WHERE id=?").bind(startDate, pairOf(u)).run();
    return json({ ok: true, relationship_start_date: startDate });
  }
  if ((m === "POST" || m === "PUT") && path === "/pair") {
    if (!isDay(body.start_date)) throw new HttpErr(400, "Некорректная дата");
    const city = str(body.city, 80), lat = num(body.lat), lon = num(body.lon);
    if (m === "PUT") { await db.prepare("UPDATE pairs SET start_date=?,city=?,lat=?,lon=? WHERE id=?").bind(body.start_date, city, lat, lon, pairOf(u)).run(); return json({ ok: true }); }
    // Pair creation is a one-time transition for users without a pair.
    // Run the conditional insert and membership update in one D1 batch so
    // concurrent requests cannot create orphaned pairs or move a user.
    const code = crypto.randomUUID().replace(/-/g, "").slice(0, 10);
    const results = await db.batch([
      db.prepare("INSERT INTO pairs(code,start_date,city,lat,lon) SELECT ?,?,?,?,? WHERE EXISTS (SELECT 1 FROM users WHERE tg_id=? AND pair_id IS NULL)")
        .bind(code, body.start_date, city, lat, lon, u.tg_id),
      db.prepare("UPDATE users SET pair_id=(SELECT id FROM pairs WHERE code=?) WHERE tg_id=? AND pair_id IS NULL")
        .bind(code, u.tg_id)
    ]);
    if (!results[0]?.meta?.changes || !results[1]?.meta?.changes) {
      throw new HttpErr(409, "Вы уже состоите в паре. Чтобы создать новое общее пространство, сначала обратитесь в поддержку.");
    }
    return json({ ok: true });
  }
  if (m === "GET" && path === "/invite") { const p: any = await db.prepare("SELECT code FROM pairs WHERE id=?").bind(pairOf(u)).first(); return json({ code: p.code, link: `https://t.me/${env.BOT_USERNAME}?start=${p.code}` }); }
  if (m === "POST" && (g = path.match(/^\/join\/(\w+)$/))) {
    const p: any = await db.prepare("SELECT id FROM pairs WHERE code=?").bind(g[1]).first();
    if (!p) throw new HttpErr(404, "Приглашение не найдено");
    // Join atomically: do not move an existing member out of another pair,
    // and do not let two concurrent requests exceed the two-person limit.
    const joined = await db.prepare("UPDATE users SET pair_id=? WHERE tg_id=? AND (pair_id=? OR (pair_id IS NULL AND (SELECT COUNT(*) FROM users WHERE pair_id=?)<2))")
      .bind(p.id, u.tg_id, p.id, p.id).run();
    if (!joined.meta.changes) {
      const current: any = await db.prepare("SELECT pair_id FROM users WHERE tg_id=?").bind(u.tg_id).first();
      if (current?.pair_id && Number(current.pair_id) !== Number(p.id)) throw new HttpErr(409, "Вы уже состоите в другой паре. Сначала отвяжите текущую пару через поддержку.");
      throw new HttpErr(409, "В паре уже двое. Приглашение больше не может быть использовано.");
    }
    return json({ ok: true });
  }
  if (m === "GET" && path === "/calendar") {
    const p: any = await db.prepare("SELECT start_date FROM pairs WHERE id=?").bind(pairOf(u)).first();
    const q = new URL(req.url).searchParams, days = Math.min(Number(q.get("days")) || 120, 400);
    const t0 = isDay(q.get("today")) ? dnum(q.get("today")!) : todayN();
    return json(await status(env, u.pair_id, p.start_date, Array.from({ length: days }, (_, i) => t0 + i)));
  }
  if (m === "POST" && path === "/calendar/override") {
    if (!isDay(body.day) || !["work", "rest", "vacation", "reset"].includes(body.kind)) throw new HttpErr(400, "Некорректные данные");
    if (body.kind === "reset") await db.prepare("DELETE FROM overrides WHERE pair_id=? AND day=?").bind(pairOf(u), body.day).run();
    else await db.prepare("REPLACE INTO overrides VALUES(?,?,?)").bind(pairOf(u), body.day, body.kind).run(); return json({ ok: true });
  }
  if (m === "GET" && path === "/weather") { const c = await coords(); return json(await weather(c.lat, c.lon)); }
  if (m === "GET" && path === "/categories") return json(Object.keys(CATS));
  if (m === "GET" && path === "/places") {
    const c = await coords(), category = new URL(req.url).searchParams.get("category") || "";
    const pair: any = await db.prepare("SELECT city FROM pairs WHERE id=?").bind(pairOf(u)).first();
    try {
      const found = await places(category, c.lat, c.lon);
      const curated: any[] = (await db.prepare("SELECT id,name,category,city,address,lat,lon,description,website,image_url FROM admin_places WHERE active=1 AND category=? AND lower(city)=lower(?)").bind(category,pair?.city || "").all()).results;
      const distance = (a:number,b:number,x:number,y:number) => { const rad=(v:number)=>v*Math.PI/180, d1=rad(x-a),d2=rad(y-b),h=Math.sin(d1/2)**2+Math.cos(rad(a))*Math.cos(rad(x))*Math.sin(d2/2)**2; return 6371000*2*Math.atan2(Math.sqrt(h),Math.sqrt(1-h)); };
      const near = curated.filter(p=>distance(c.lat,c.lon,p.lat,p.lon)<=15000).map(p=>({id:p.id,name:p.name,address:p.address||"Адрес не указан",lat:p.lat,lon:p.lon,category:p.category,description:p.description||"",image_url:p.image_url||"",hours:"Нет данных",map:p.website||"https://www.openstreetmap.org/?mlat="+p.lat+"&mlon="+p.lon,source:"curated"}));
      const merged: any[] = [];
      for (const place of [...near, ...found]) {
        const name = String(place.name || "").trim().replace(/\s+/g, " ").toLocaleLowerCase("ru");
        const duplicate = merged.some(existing => String(existing.name || "").trim().replace(/\s+/g, " ").toLocaleLowerCase("ru") === name && distance(existing.lat, existing.lon, place.lat, place.lon) <= 120);
        if (name && !duplicate) merged.push(place);
      }
      await logAdminSearch(db, { pairId: u.pair_id, tgId: u.tg_id, kind: "places", category, city: pair?.city, count: merged.length });
      return json(merged);
    } catch (e) {
      await logAdminSearch(db, { pairId: u.pair_id, tgId: u.tg_id, kind: "places", category, city: pair?.city, ok: false, error: e instanceof Error ? e.message : "Search failed" });
      throw e;
    }
  }
  if (m === "GET" && path === "/assistant/history") {
    const pairId = pairOf(u);
    const chatId = "web:" + pairId;
    const rows = await db.prepare("SELECT cm.id,cm.role,cm.content,cm.tg_id,u.name AS author_name FROM chat_messages cm LEFT JOIN users u ON u.tg_id=cm.tg_id WHERE cm.chat_id=? AND cm.pair_id=? ORDER BY cm.id DESC LIMIT 40").bind(chatId,pairId).all();
    return json({ messages: (rows.results as any[]).reverse().map(row => ({
      id: row.id,
      role: row.role === "assistant" ? "assistant" : "user",
      content: String(row.content || ""),
      author: row.role === "assistant" ? "Катюша" : String(row.author_name || "Участник")
    })) });
  }
  if (m === "POST" && path === "/assistant") {
    const pairId = pairOf(u);
    const question = str(body.message, 1500, true);
    const chatId = "web:" + pairId;
    const capturedPreference = !!extractCouplePreference(question);
    const answer = await chatAssistantReply(env, chatId, pairId, Number(u.tg_id), String(u.name || "Участник").slice(0, 80), question);
    // Preference captures return early inside chatAssistantReply; preserve those turns in the shared web conversation too.
    if (capturedPreference) {
      await db.prepare("INSERT INTO chat_messages(chat_id,pair_id,tg_id,role,content) VALUES(?,?,?,'user',?)").bind(chatId,pairId,Number(u.tg_id),question.slice(0,1500)).run();
      await db.prepare("INSERT INTO chat_messages(chat_id,pair_id,tg_id,role,content) VALUES(?,?,0,'assistant',?)").bind(chatId,pairId,answer.slice(0,3900)).run();
      await db.prepare("DELETE FROM chat_messages WHERE chat_id=? AND id NOT IN (SELECT id FROM chat_messages WHERE chat_id=? ORDER BY id DESC LIMIT 40)").bind(chatId,chatId).run();
    }
    return json({ answer });
  }
  if (m === "POST" && path === "/ai") {
    try {
    if (!["today", "weekend", "surprise", "weather_changed", "new"].includes(body.mode)) throw new HttpErr(400, "Некорректный режим");
    const cfg = await readAdminConfig(db); const c = await coords(), w = await weather(c.lat, c.lon), d = w.daily;
    const pair: any = await db.prepare("SELECT city,start_date FROM pairs WHERE id=?").bind(pairOf(u)).first();
    const baseDay = isDay(body.today) ? dnum(body.today) : todayN();
    const upcoming = await status(env, pairOf(u), pair.start_date, Array.from({length: 21}, (_, i) => baseDay + i));
    const scheduledRestDays = upcoming.filter(x => x.status === "rest" || x.status === "vacation").slice(0, 2).map(x => x.day);
    // Never substitute today's weather for a future date outside the forecast horizon.
    const forecastDates = new Set<string>(d.time || []);
    const restDays = scheduledRestDays.filter((day: string) => forecastDates.has(day));
    const restForecast = restDays.map((day: string) => {
      const i = d.time.indexOf(day);
      const hours = (w.hourly?.time || []).map((time: string, n: number) => ({ time, n }))
        .filter((x: any) => x.time.startsWith(day) && [9, 12, 15, 18, 21].includes(Number(x.time.slice(11, 13))))
        .map((x: any) => ({ time: x.time.slice(11, 16), temperature: w.hourly.temperature_2m[x.n], feelsLike: w.hourly.apparent_temperature[x.n], description: weatherDescription(w.hourly.weather_code[x.n]), rainChance: w.hourly.precipitation_probability[x.n], rainMm: w.hourly.precipitation[x.n], wind: w.hourly.wind_speed_10m[x.n] }));
      return i >= 0 ? { day, description: weatherDescription(d.weather_code[i]), max: d.temperature_2m_max[i], min: d.temperature_2m_min[i], rainChance: d.precipitation_probability_max[i], rainMm: d.precipitation_sum[i], wind: d.wind_speed_10m_max[i], hours } : null;
    }).filter(Boolean);
    const forecastIndex = restDays.length ? d.time.indexOf(restDays[0]) : -1;
    const [mo, weatherCats] = forecastIndex >= 0
      ? mood(d.temperature_2m_max[forecastIndex], d.precipitation_probability_max[forecastIndex] ?? 0, d.wind_speed_10m_max[forecastIndex])
      : ["прогноз на даты выходных пока недоступен", [] as string[]];
    const pref = str(body.mood, 30);
    const configuredCats = pref === "active" ? cfg.criteria.categories.active : pref === "romantic" ? cfg.criteria.categories.romantic : pref === "calm" ? cfg.criteria.categories.calm : cfg.criteria.categories.default;
    // In automatic mode put weather-appropriate indoor options first, then add admin defaults.
    const cats = [...new Set([...weatherCats, ...configuredCats])];
    const [memoryRows, preferenceRows, signalRows, reviewRows, decisionRows] = await Promise.all([
      db.prepare("SELECT title,place,day,rating,comment FROM memories WHERE pair_id=? ORDER BY day DESC LIMIT 30").bind(u.pair_id).all(),
      db.prepare("SELECT cp.kind,cp.value,cp.created_by,cp.created_at,u.name AS author_name FROM couple_preferences cp LEFT JOIN users u ON u.tg_id=cp.created_by WHERE cp.pair_id=? ORDER BY cp.created_at DESC,cp.id DESC LIMIT 40").bind(u.pair_id).all(),
      db.prepare("SELECT kind,scope,signal_key,value,created_by,author_name,hits,first_seen,last_seen FROM couple_preference_signal_rollups WHERE pair_id=? ORDER BY last_seen DESC,id DESC LIMIT 40").bind(u.pair_id).all(),
      db.prepare("SELECT name,city,address,rating,comment,updated_at FROM place_reviews WHERE pair_id=? ORDER BY updated_at DESC,id DESC LIMIT 60").bind(u.pair_id).all(),
      db.prepare("SELECT event,option,reason,author_name,created_at FROM couple_decision_history WHERE pair_id=? ORDER BY created_at DESC,id DESC LIMIT 30").bind(u.pair_id).all()
    ]);
    const couplePreferences = preferenceRows.results as any[];
    const coupleReviews = reviewRows.results as any[];
    const coupleProfile = buildCoupleProfile({
      preferences: couplePreferences,
      signals: signalRows.results as any[],
      reviews: coupleReviews,
      memories: memoryRows.results as any[],
      decisions: decisionRows.results as any[]
    });
    const visitedPlaces = [
      ...(memoryRows.results as any[]).map((r:any)=>r.place).filter(Boolean),
      ...couplePreferences.filter(x=>x.kind==="visited").map(x=>x.value)
    ].map(String);
    const visited = [
      ...(memoryRows.results as any[]).flatMap((r:any)=>[r.title,r.place].filter(Boolean)),
      ...couplePreferences.filter(x=>x.kind==="visited").map(x=>x.value)
    ];
    const disliked = couplePreferences.filter(x=>x.kind==="dislike"||x.kind==="avoid").map(x=>String(x.value));
    const lowRated = coupleProfile.low_rated_places.map((x:any)=>String(x.place));
    const rejectedOptions = coupleProfile.rejected_options.map((x:any)=>String(x.option));
    const normalizePlaceName = (value: unknown) => String(value || "").trim().toLocaleLowerCase("ru").replace(/ё/g, "е").replace(/[«»"'.,!?()]/g, "").replace(/\s+/g, " ");
    const normalizePreference = (value: unknown) => String(value || "").toLocaleLowerCase("ru").replace(/ё/g, "е").replace(/[«»"'.,!?()]/g, "").replace(/\s+/g, " ").trim();
    const [categoryResults, katyushaCatalog] = await Promise.all([
      Promise.allSettled(cats.slice(0, cfg.criteria.maxCategories).map(cat =>
        places(cat, c.lat, c.lon, ["ski_slope","ski_resort"].includes(cat) ? 50000 : cfg.criteria.radius, 100)
      )),
      loadKatyushaCatalog().catch(error => { console.warn("Katyusha planner catalog unavailable", error); return []; })
    ]);
    const catalogCategoryMap: Record<string,string> = {
      restaurant:"restaurant", cafe:"cafe", foodcourt:"restaurant", bowling:"bowling", billiards:"billiards", karting:"karting", trampoline_park:"trampoline_park", paintball:"paintball",
      park:"park", garden:"park", botanical_garden:"park", nature:"park", embankment:"park", square:"park", zoo:"zoo", petting_zoo:"zoo", animal_farm:"zoo", farm:"zoo", capybara_farm:"zoo", llama_farm:"zoo", alpaca_farm:"zoo", equestrian:"attraction", horse_riding:"attraction",
      museum:"museum", spa:"spa", bath:"bathhouse", thermal:"spa",
      gaming:"pc_club", esports:"pc_club", entertainment:"arcade",
      hookah:"hookah_lounge", lounge:"hookah_lounge", nightclub:"nightclub",
      aquapark:"water_park", trips:"adventure_park", recreation:"adventure_park",
      resort:"adventure_park", sea:"adventure_park", boat:"adventure_park"
    };
    const catalogPlaces: any[] = katyushaCatalog.flatMap(place => {
      if (!cityMatchesCatalog(String(place.city || ""), String(pair.city || ""))) return [];
      if (place.is_approx || !["verified","partially_verified","user_provided","coordinates_provided"].includes(String(place.verification_status || ""))) return [];
      const category = catalogCategoryMap[String(place.category || "").toLowerCase()];
      if (!category || !CATS[category]) return [];
      const lat = Number(place.latitude), lon = Number(place.longitude);
      const distanceKm = haversineKm({ lat: c.lat, lon: c.lon }, { lat, lon });
      if (distanceKm === null || distanceKm > Math.max(1000, Math.min(50000, Number(cfg.criteria.radius) || 15000)) / 1000) return [];
      return [{
        name: place.title, address: place.address || "Адрес не указан", lat, lon, category,
        hours: place.opening_hours || "Нет данных", fee: null, website: place.website || null,
        map: place.map_url || `https://www.openstreetmap.org/?mlat=${lat}&mlon=${lon}`,
        image_url: place.image || null, description: place.description || "",
        source: "Каталог Катюши", verification_status: place.verification_status || "unverified",
        is_approx: !!place.is_approx
      }];
    });
    let found: any[] = [...catalogPlaces, ...categoryResults.flatMap(result => result.status === "fulfilled" ? result.value.slice(0, cfg.criteria.maxPlaces) : [])];
    // Respect the couple's standing exclusions before AI and fallback ranking.
    found = found.filter(place => !isExcludedActivity(place));
    found = found.filter(x => {
      const name=String(x.name||"");
      if (matchesPlaceReference(name,visitedPlaces)) return false;
      if (matchesPlaceReference(name,disliked) || matchesPlaceReference(name,lowRated)) return false;
      // A rejected named venue is excluded only on a conservative whole-label match.
      if (rejectedOptions.some((option:string) => samePlaceLabel(name, option))) return false;
      return true;
    });
    // Weather safety first; never turn a poor forecast into an outdoor recommendation.
    const weatherEligibleDays = restForecast.filter((f: any) => {
      const safeHours = (f.hours || []).filter((h: any) => (h.rainChance ?? 100) < 40 && (h.rainMm ?? 99) < 0.5 && h.wind < 35 && h.temperature >= 4 && h.temperature <= 33);
      return safeHours.length >= 3 && (f.rainMm ?? 99) < 1.5 && (f.rainChance ?? 100) < 40 && f.wind < 35;
    }).map((f: any) => f.day);
    const hasSafeOutdoorSlot = weatherEligibleDays.length > 0;
    // Outdoor recommendations must fit the actual time slot, not merely the day's average forecast.
    const weatherEligibleDayParts = new Map<string, Set<string>>();
    for (const forecast of restForecast as any[]) {
      const safeParts = new Set<string>();
      for (const hour of (forecast.hours || [])) {
        const hourNumber = Number(String(hour.time || "").slice(0, 2));
        const safe = (hour.rainChance ?? 100) < 40 && (hour.rainMm ?? 99) < 0.5 && hour.wind < 35 && hour.temperature >= 4 && hour.temperature <= 33;
        if (!safe) continue;
        if (hourNumber >= 6 && hourNumber < 12) safeParts.add("Утро");
        else if (hourNumber >= 12 && hourNumber < 18) safeParts.add("День");
        else if (hourNumber >= 18 && hourNumber <= 22) safeParts.add("Вечер");
      }
      weatherEligibleDayParts.set(forecast.day, safeParts);
    }
    const hasWinterSlot = restForecast.some((f: any) => (f.hours || []).some((h: any) => h.rainChance < 40 && h.wind < 35 && h.temperature <= 5));
    // These categories are outdoor or weather-dependent unless the venue's data explicitly proves otherwise.
    const outdoorCategories = new Set(["park","quad_bikes","horse_riding","ropes_course","adventure_park","theme_park","zoo","karting","paintball","water_park","mini_golf"]);
    // Balance the whole weekend by experience type, not just exact venue category.
    const experienceFamily = (category: string): string => {
      if (["spa","spa_center","sauna","bathhouse","massage","hamam"].includes(category)) return "wellness";
      if (["park","zoo","horse_riding","quad_bikes","ropes_course","adventure_park","theme_park","water_park","mini_golf"].includes(category)) return "outdoors";
      if (["museum","gallery","theatre","cinema","concert_hall","historic_site","art_space"].includes(category)) return "culture";
      if (["karting","paintball","bowling","ice_rink","climbing","pc_club","billiards"].includes(category)) return "active_entertainment";
      if (["cafe","restaurant","food_court","bakery"].includes(category)) return "food";
      if (["bar","pub","nightclub","wine_bar","hookah_lounge","brewery"].includes(category)) return "nightlife";
      if (["shopping_mall","market","shopping"].includes(category)) return "shopping";
      if (["aquarium","amusement_park","arcade"].includes(category)) return "family_entertainment";
      return category || "other";
    };
    found = found.filter(x => {
      if (outdoorCategories.has(x.category) && !hasSafeOutdoorSlot) return false;
      if (["ski_slope","ski_resort"].includes(x.category) && !hasWinterSlot) return false;
      return true;
    });
    // Deduplicate venues, then interleave categories so the AI sees a balanced shortlist
    // instead of five similar places followed by five more of the same kind.
    const uniqueNames = new Set<string>(), grouped = new Map<string, any[]>();
    for (const place of found) {
      const name = normalizePlaceName(place.name);
      if (!name || uniqueNames.has(name)) continue;
      uniqueNames.add(name);
      const category = String(place.category || "other");
      if (!grouped.has(category)) grouped.set(category, []);
      const cap = category === "cafe" || category === "restaurant" ? 1 : 2;
      if (grouped.get(category)!.length < cap) grouped.get(category)!.push(place);
    }
    const balanced: any[] = [];
    const queues = [...grouped.values()];
    while (queues.some(queue => queue.length)) {
      for (const queue of queues) if (queue.length) balanced.push(queue.shift());
    }
    found = balanced.slice(0, 24);
    // Recheck a small shortlist from the static catalogue live; OSM-sourced discoveries are already live.
    const liveCandidates = found.map((place: any, index: number) => ({ place, index }))
      .filter((entry: any) => entry.place.source === "Каталог Катюши").slice(0, 8);
    const refreshedCandidates = await Promise.all(liveCandidates.map(async (entry: any) => ({
      index: entry.index, place: await verifyPlaceLive(entry.place)
    })));
    for (const refreshed of refreshedCandidates) found[refreshed.index] = refreshed.place;
    const dateLabel = scheduledRestDays.length ? scheduledRestDays.join(" и ") : "даты выходных не определены";
    if (!found.length) {
      await logAdminSearch(db, { pairId: u.pair_id, tgId: u.tg_id, kind: "ai", city: pair.city, count: 0, source: "rules", ok: false, error: "Не найдено проверенных мест" });
      return json({ source: "rules", weather: mo, dates: scheduledRestDays, forecastAvailable: restForecast.length > 0, places: [], text: "Погода в " + (pair.city || "вашем городе") + ": " + mo + ". На ближайшие выходные по вашему графику: " + dateLabel + ". Пока не удалось получить проверенные места рядом. Не буду предлагать случайные заведения из других городов — попробуйте обновить подборку позже." });
    }
    const dateWeekday = (day: string) => new Intl.DateTimeFormat("ru-RU", { timeZone: "Asia/Baku", weekday: "long" }).format(new Date(day + "T12:00:00+04:00"));
    const ctx = { город: pair.city || "не указан", профиль_пары: coupleProfile, история_решений_пары: decisionRows.results, даты_выходных: scheduledRestDays.map((day: string) => ({ date: day, weekday: dateWeekday(day) })), дни_для_улицы_по_почасовому_прогнозу: weatherEligibleDays, безопасные_слоты_для_улицы: Object.fromEntries([...weatherEligibleDayParts.entries()].map(([day, parts]) => [day, [...parts]])), прогноз_погоды_на_эти_даты_доступен: restForecast.length > 0, режим: body.mode, настроение: pref || "любое", бюджет: str(body.budget, 100) || (couplePreferences.find(x=>x.kind==="budget")?.value || "Нет данных"), посещено: visited, предпочтения_пары: couplePreferences, оценки_мест: coupleReviews, места_которые_не_нравятся_или_не_предлагать: disliked, места_с_низкой_оценкой: coupleProfile.low_rated_places, отклонённые_варианты: coupleProfile.rejected_options, погода: { сейчас: weatherDescription(w.current.weather_code), температура: w.current.temperature_2m, ощущается_как: w.current.apparent_temperature, влажность: w.current.relative_humidity_2m, ветер: w.current.wind_speed_10m, прогноз_на_выходные: restForecast }, правила_погоды: { почасовой_прогноз_обязателен: true, улица_разрешена_только_в_дни_из_списка_дни_для_улицы: true, если_день_не_в_списке_только_помещения: true }, реальные_места: found.map(x => ({ name: x.name, address: x.address, category: ({ pc_club: "компьютерный клуб", ice_rink: "каток", quad_bikes: "квадроциклы", zoo: "зоопарк", aquarium: "океанариум", ski_slope: "горнолыжная трасса", ski_resort: "горнолыжный курорт", horse_riding: "конные прогулки", climbing: "скалодром", ropes_course: "верёвочный парк", trampoline_park: "батутный центр", laser_tag: "лазертаг", adventure_park: "парк приключений", theme_park: "парк аттракционов", museum: "музей", indoor_playground: "крытый игровой центр", spa: "SPA", sauna: "сауна", bathhouse: "баня и хамам", massage: "массажный салон", bar: "бар", pub: "паб", nightclub: "ночной клуб", wine_bar: "винный бар", hookah_lounge: "кальянная", brewery: "пивоварня", water_park: "аквапарк", arcade: "игровой зал" } as Record<string,string>)[x.category] || x.category, hours: x.hours, fee: x.fee || null, website: x.website || null, live_check: x.live_check || null, live_checked_at: x.live_checked_at || null, image_url: x.image_url || null, map: x.map || null, source: x.source || "OpenStreetMap", verification_status: x.verification_status || null, is_approx: !!x.is_approx })) };
    const system = (cfg.ai.systemPrompt ? cfg.ai.systemPrompt + "\n\n" : "") + "Ты планировщик выходных для пары. Отвечай по-русски. Никогда не предлагай квесты, комнаты страха и VR-комнаты. Используй только реальные_места из контекста и возвращай СТРОГО JSON без Markdown в формате {\"summary\":\"короткая сводка погоды и логики\",\"days\":[{\"date\":\"YYYY-MM-DD\",\"items\":[{\"time\":\"Утро/День/Вечер\",\"place\":\"точное name из списка\",\"category\":\"точная category\",\"reason\":\"краткая причина без выдуманных услуг\"}]}]}. Не добавляй другие поля и никакого текста вне JSON. Даты бери только из даты выходных. В каждом дне максимум 3 пункта; категории в пределах одного дня не повторяются, а также не повторяй один и тот же формат в соседние дни, если есть альтернатива. Кафе и рестораны — максимум одно заведение каждого формата на весь план. Используй только точные названия и категории из реальные_места. Для каждой даты составь насыщенный, но реалистичный план: по возможности 2–3 разных занятия — утро, день и вечер; не ограничивайся одним пунктом, если в списке есть другие подходящие места. Не пропускай даты. В контексте у каждой даты указан точный день недели — не подменяй пятницу субботой или субботу воскресеньем. Не придумывай часы, адреса, цены, рейтинги, услуги и факты о местах. Если часы работы неизвестны, не утверждай, что место открыто. Разнообразие обязательно: не повторяй одну и ту же категорию мест в разные даты; не перегружай план похожими форматами (например, несколько SPA/хамамов или несколько парков). На весь план допускается не более двух занятий из одной широкой группы впечатлений. Погода обязательна: уличные и частично уличные категории (зоопарк, картинг, квадроциклы, конные прогулки, парки, мини-гольф, верёвочные и приключенческие парки) разрешены только в конкретные слоты из безопасные_слоты_для_улицы для соответствующей даты. В остальные слоты и даты выбирай только помещения. Если нет подходящих мест, оставь меньше пунктов, не заполняй план выдумками. Учитывай профиль_пары и историю_решений_пары: помни причины прошлых выборов и отказов, не предлагай снова отвергнутый вариант по той же причине, если обстоятельства не изменились; не повторяй недавно выбранные места без явной просьбы. Учитывай предпочтения, оценки, бюджет и посещённые места. Места с оценкой 1–6 исключены заранее как по отзывам, так и по сохранённым воспоминаниям о посещениях; не возвращай их в план. Отклонённые ранее конкретные заведения также исключены при точном совпадении названия; не трактуй отказ от общего формата как отказ от каждого заведения этого типа. Сначала соблюдай жёсткие ограничения: даты по графику, погодная безопасность, явные запреты и низкие оценки; затем подбирай компромисс по конфликтующим вкусам; после этого ранжируй по интересам, бюджету и разнообразию. Если preference_conflicts содержит разногласие, не отбрасывай интерес одного партнёра и не навязывай другому неприятную активность: предложи нейтральный компромисс или разные по характеру пункты в рамках дня. Явное «не предлагать» важнее обычного предпочтения. Не считай неизвестную цену подходящей бюджету: отмечай, что цену нужно уточнить, и не называй её дешёвой. Используй оценки 9–10 как сильный положительный сигнал, 7–8 как нейтральный/умеренно положительный, 1–6 исключай, если пара явно не попросила пересмотреть. Если у места есть image_url, оно будет показано в карточке. Предпочитай места со статусом verification_status verified; если используешь место с другим статусом или is_approx=true, не называй его проверенным и не утверждай, что координаты точные. Не ставь бары и клубы утром или днём.";
    const prompt = JSON.stringify(ctx);
    const providers: Array<{ name: string; run: (timeoutMs: number) => Promise<string> }> = [];
    if (env.OPENROUTER_API_KEY) providers.push({ name: "openrouter", run: async (timeoutMs) => {
      const r = await fetch("https://openrouter.ai/api/v1/chat/completions", { method: "POST", headers: { Authorization: `Bearer ${env.OPENROUTER_API_KEY}`, "Content-Type": "application/json", "HTTP-Referer": env.WEBAPP_URL, "X-Title": "Наши выходные" }, body: JSON.stringify({ model: cfg.ai.openrouterModel, messages: [{ role: "system", content: system }, { role: "user", content: prompt }], temperature: cfg.ai.temperature }), signal: AbortSignal.timeout(timeoutMs) });
      if (!r.ok) throw new Error("OpenRouter HTTP " + r.status);
      const j: any = await r.json(); const t = j.choices?.[0]?.message?.content; if (!t) throw new Error("OpenRouter returned empty response"); return t;
    }});
    if (env.GROQ_API_KEY) providers.push({ name: "groq", run: async (timeoutMs) => {
      const r = await fetch("https://api.groq.com/openai/v1/chat/completions", { method: "POST", headers: { Authorization: `Bearer ${env.GROQ_API_KEY}`, "Content-Type": "application/json" }, body: JSON.stringify({ model: cfg.ai.groqModel, messages: [{ role: "system", content: system }, { role: "user", content: prompt }], temperature: cfg.ai.temperature }), signal: AbortSignal.timeout(timeoutMs) });
      if (!r.ok) throw new Error("Groq HTTP " + r.status);
      const j: any = await r.json(); const t = j.choices?.[0]?.message?.content; if (!t) throw new Error("Groq returned empty response"); return t;
    }});
    if (env.GOOGLE_OAUTH_TOKEN) providers.push({ name: "google", run: async (timeoutMs) => {
      const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${cfg.ai.googleModel}:generateContent`, { method: "POST", headers: { Authorization: `Bearer ${env.GOOGLE_OAUTH_TOKEN}`, "Content-Type": "application/json" }, body: JSON.stringify({ systemInstruction: { parts: [{ text: system }] }, contents: [{ role: "user", parts: [{ text: prompt }] }], generationConfig: { temperature: cfg.ai.temperature } }), signal: AbortSignal.timeout(timeoutMs) });
      if (!r.ok) throw new Error("Google Gemini HTTP " + r.status);
      const j: any = await r.json(); const t = j.candidates?.[0]?.content?.parts?.map((p: any) => p.text || "").join(""); if (!t) throw new Error("Google Gemini returned empty response"); return t;
    }});
    const orderedProviders = cfg.ai.provider === "auto" ? providers : [...providers.filter(p => p.name === cfg.ai.provider), ...providers.filter(p => p.name !== cfg.ai.provider)];
    const aiDeadline = Date.now() + 17000;
    for (const provider of (cfg.ai.enabled ? orderedProviders : [])) {
      const remaining = aiDeadline - Date.now();
      if (remaining < 1200) break;
      try {
        const raw = await provider.run(Math.min(9000, remaining));
        let parsed: any;
        try { parsed = JSON.parse(raw.replace(/^\s*\`\`\`(?:json)?\s*/i, "").replace(/\s*\`\`\`\s*$/, "")); } catch { throw new Error("AI returned invalid plan JSON"); }
        if (!parsed || !Array.isArray(parsed.days)) throw new Error("AI plan has no days array");
        const byName = new Map(found.map(x => [normalizePlaceName(x.name), x]));
        const cleanDays: any[] = [];
        const globalLimitedCategories = new Set<string>();
        // Keep the whole multi-day plan varied: do not repeat an activity category on another date.
        const globalPlanCategories = new Set<string>();
        const globalExperienceCounts = new Map<string, number>();
        const canUseExperience = (category: string) => (globalExperienceCounts.get(experienceFamily(category)) || 0) < 2;
        const markExperience = (category: string) => { const family = experienceFamily(category); globalExperienceCounts.set(family, (globalExperienceCounts.get(family) || 0) + 1); };
        const nightlifeCategories = new Set(["bar","pub","nightclub","wine_bar","hookah_lounge","brewery"]);
        const addVenue = (venue: any, time: string, reason: string) => ({
          time, place: venue.name, category: venue.category, reason: reason.slice(0, 180),
          address: venue.address, map: venue.map, lat: venue.lat, lon: venue.lon,
          distanceKm: haversineKm({ lat: c.lat, lon: c.lon }, venue), fee: venue.fee || null, website: venue.website || null,
          hours: venue.hours, image_url: venue.image_url || null, source: venue.source || "OpenStreetMap",
          verification_status: venue.verification_status || null, is_approx: !!venue.is_approx
        });
        const dayPartTimes = ["Утро", "День", "Вечер"];
        const getDayPart = (value: unknown): string => {
          const time = String(value || "").toLowerCase();
          if (/утр/.test(time)) return "Утро";
          if (/дн|после обеда/.test(time)) return "День";
          if (/веч|ноч/.test(time)) return "Вечер";
          return "";
        };
        for (const date of scheduledRestDays) {
          const sourceDay = Array.isArray(parsed.days) ? parsed.days.find((x: any) => x.date === date) : null;
          const items: any[] = [], dayCategories = new Set<string>(), usedDayParts = new Set<string>();
          for (const item of (Array.isArray(sourceDay?.items) ? sourceDay.items : [])) {
            const venue = byName.get(normalizePlaceName(item.place));
            const dayPart = getDayPart(item.time);
            if (!venue || !dayPart || usedDayParts.has(dayPart) || venue.category !== item.category || dayCategories.has(venue.category) || globalPlanCategories.has(venue.category) || !canUseExperience(venue.category)) continue;
            if (outdoorCategories.has(venue.category) && !weatherEligibleDayParts.get(date)?.has(dayPart)) continue;
            if (nightlifeCategories.has(venue.category) && dayPart !== "Вечер") continue;
            if (["cafe","restaurant"].includes(venue.category) && globalLimitedCategories.has(venue.category)) continue;
            dayCategories.add(venue.category);
            globalPlanCategories.add(venue.category);
            markExperience(venue.category);
            usedDayParts.add(dayPart);
            if (["cafe","restaurant"].includes(venue.category)) globalLimitedCategories.add(venue.category);
            items.push(addVenue(venue, String(item.time || dayPart), String(item.reason || "Подходит под ваши предпочтения и условия погоды.")));
            if (items.length >= 3) break;
          }
          // Rank fallback venues by the user's actual mood, weather fit and only explicit fee data.
          const budgetText = String(str(body.budget, 100) || couplePreferences.find(x => x.kind === "budget")?.value || "").toLocaleLowerCase("ru");
          const prefersLowCost = /бюджет|эконом|недорог|дешев|бесплат|минимал/.test(budgetText);
          const rankedFallback = found.map((venue, index) => {
            let score = 0;
            if (configuredCats.includes(venue.category)) score += 3;
            if (weatherCats.includes(venue.category)) score += 4;
            if (pref === "romantic" && ["restaurant","cafe","spa","museum","park","zoo","horse_riding"].includes(venue.category)) score += 2;
            if (pref === "active" && ["karting","quad_bikes","bowling","ice_rink","climbing","pc_club","paintball"].includes(venue.category)) score += 2;
            if (pref === "calm" && ["spa","spa_center","sauna","bathhouse","massage","museum","aquarium","cinema","pottery"].includes(venue.category)) score += 2;
            if (prefersLowCost && venue.fee === "бесплатно") score += 4;
            if (prefersLowCost && venue.fee && venue.fee !== "бесплатно") score -= 1;
            const review = coupleReviews.find((entry: any) => normalizePreference(entry.name) === normalizePreference(venue.name));
            if (review && Number(review.rating) >= 9) score += 4;
            else if (review && Number(review.rating) >= 8) score += 2;
            if (venue.verification_status === "verified") score += 1;
            if (venue.is_approx) score -= 1;
            const distanceKm = haversineKm({ lat: c.lat, lon: c.lon }, { lat: Number(venue.lat), lon: Number(venue.lon) });
            if (distanceKm !== null && distanceKm <= 5) score += 2;
            else if (distanceKm !== null && distanceKm <= 10) score += 1;
            return { venue, score, index };
          }).sort((a, b) => b.score - a.score || a.index - b.index).map(x => x.venue);
          // Complete thin AI plans with distinct real venues instead of leaving empty dayparts.
          for (const venue of rankedFallback) {
            if (items.length >= 3) break;
            if (dayCategories.has(venue.category) || globalPlanCategories.has(venue.category) || !canUseExperience(venue.category) || (outdoorCategories.has(venue.category) && !weatherEligibleDays.includes(date))) continue;
            if (nightlifeCategories.has(venue.category) && usedDayParts.has("Вечер")) continue;
            if (["cafe","restaurant"].includes(venue.category) && globalLimitedCategories.has(venue.category)) continue;
            const time = dayPartTimes.find(part => !usedDayParts.has(part) && (!outdoorCategories.has(venue.category) || weatherEligibleDayParts.get(date)?.has(part)));
            if (!time) continue;
            dayCategories.add(venue.category);
            globalPlanCategories.add(venue.category);
            markExperience(venue.category);
            usedDayParts.add(time);
            if (["cafe","restaurant"].includes(venue.category)) globalLimitedCategories.add(venue.category);
            items.push(addVenue(venue, time, "Дополнительная идея из реального каталога мест, подобранная с учётом погоды и ваших предпочтений."));
          }
          if (items.length) cleanDays.push({ date, items });
        }
        if (!cleanDays.length) throw new Error("AI plan did not contain verifiable places");
        for (let i = 0; i < cleanDays.length; i++) cleanDays[i] = optimizeDayRoute(cleanDays[i], { lat: c.lat, lon: c.lon });
        const summaryByDate = cleanDays.map(day => { const weekday = dateWeekday(day.date); const forecast = restForecast.find((item: any) => item.day === day.date); const weatherText = forecast ? forecast.description + (forecast.rainMm > 0.2 ? ", возможен дождь" : "") : "прогноз недоступен"; const outdoor = day.items.some((item: any) => outdoorCategories.has(item.category)); return weekday.charAt(0).toLocaleUpperCase("ru") + weekday.slice(1) + " " + day.date + ": " + weatherText + ". " + (outdoor ? "Есть подходящие варианты на улице." : "Подобраны варианты в помещениях."); }).join(" ");
        const text = [summaryByDate, ...cleanDays.map(day =>
          day.date + "\n" + day.items.map((item: any, i: number) => (i + 1) + ". " + item.time + ": " + item.place + " — " + item.reason).join("\n")
        )].join("\n\n");
        await logAdminSearch(db, { pairId: u.pair_id, tgId: u.tg_id, kind: "ai", city: pair.city, count: found.length, source: provider.name });
        return json({ source: provider.name, weather: mo, dates: scheduledRestDays, forecastAvailable: restForecast.length > 0, places: found.slice(0, 8).map(venue => ({ ...venue, distanceKm: haversineKm({ lat: c.lat, lon: c.lon }, venue), source: venue.source || "OpenStreetMap" })), plan: cleanDays, text });
      } catch (e) {
        await logAdminSearch(db, { pairId: u.pair_id, tgId: u.tg_id, kind: "ai_provider", city: pair.city, count: found.length, source: provider.name, ok: false, error: e instanceof Error ? e.message : "AI provider failed" });
        console.warn("AI provider failed:", provider.name, e);
      }
    }
    // Deterministic fallback: still return a useful, verified shortlist if every AI provider times out.
    const fallbackDays: any[] = [];
    const usedFallbackCategories = new Set<string>();
    const fallbackExperienceCounts = new Map<string, number>();
    const fallbackBudgetText = String(str(body.budget, 100) || couplePreferences.find(x => x.kind === "budget")?.value || "").toLocaleLowerCase("ru");
    const fallbackPrefersLowCost = /бюджет|эконом|недорог|дешев|бесплат|минимал/.test(fallbackBudgetText);
    const fallbackRanked = found.map((venue, index) => {
      let score = 0;
      if (configuredCats.includes(venue.category)) score += 3;
      if (weatherCats.includes(venue.category)) score += 4;
      if (pref === "romantic" && ["restaurant","cafe","spa","museum","park","zoo","horse_riding"].includes(venue.category)) score += 2;
      if (pref === "active" && ["karting","quad_bikes","bowling","ice_rink","climbing","pc_club","paintball"].includes(venue.category)) score += 2;
      if (pref === "calm" && ["spa","spa_center","sauna","bathhouse","massage","museum","aquarium","cinema","pottery"].includes(venue.category)) score += 2;
      if (fallbackPrefersLowCost && venue.fee === "бесплатно") score += 4;
      if (fallbackPrefersLowCost && venue.fee && venue.fee !== "бесплатно") score -= 1;
      const review = coupleReviews.find((entry: any) => normalizePreference(entry.name) === normalizePreference(venue.name));
      if (review && Number(review.rating) >= 9) score += 4;
      else if (review && Number(review.rating) >= 8) score += 2;
      if (venue.verification_status === "verified") score += 1;
      if (venue.is_approx) score -= 1;
      const distanceKm = haversineKm({ lat: c.lat, lon: c.lon }, { lat: Number(venue.lat), lon: Number(venue.lon) });
      if (distanceKm !== null && distanceKm <= 5) score += 2;
      else if (distanceKm !== null && distanceKm <= 10) score += 1;
      return { venue, score, index };
    }).sort((a, b) => b.score - a.score || a.index - b.index);
    const fallbackDayParts = ["Утро", "День", "Вечер"];
    for (const day of scheduledRestDays) {
      const items: any[] = [];
      let routeAnchor: any = validCoordinates({ lat: c.lat, lon: c.lon }) ? { lat: c.lat, lon: c.lon } : null;
      const remaining = [...fallbackRanked];
      while (items.length < 3) {
        const fallbackTime = fallbackDayParts[items.length];
        const eligible = remaining.filter(({ venue }) =>
          !usedFallbackCategories.has(venue.category) &&
          (fallbackExperienceCounts.get(experienceFamily(venue.category)) || 0) < 2 &&
          (!outdoorCategories.has(venue.category) || weatherEligibleDayParts.get(day)?.has(fallbackTime)) &&
          !["bar","pub","nightclub","wine_bar","hookah_lounge","brewery"].includes(venue.category)
        );
        if (!eligible.length) break;
        // Keep the strongest preference/weather match, but penalize long hops from the previous stop.
        eligible.sort((a, b) => {
          const distanceA = routeAnchor ? haversineKm(routeAnchor, a.venue) : null;
          const distanceB = routeAnchor ? haversineKm(routeAnchor, b.venue) : null;
          const routeScoreA = a.score - (distanceA === null ? 0 : Math.min(8, distanceA * 0.35));
          const routeScoreB = b.score - (distanceB === null ? 0 : Math.min(8, distanceB * 0.35));
          return routeScoreB - routeScoreA || a.index - b.index;
        });
        const selected = eligible[0];
        const venue = selected.venue;
        remaining.splice(remaining.findIndex(x => x.index === selected.index), 1);
        usedFallbackCategories.add(venue.category);
        const family = experienceFamily(venue.category);
        fallbackExperienceCounts.set(family, (fallbackExperienceCounts.get(family) || 0) + 1);
        items.push({ time: fallbackTime, place: venue.name, category: venue.category, reason: "Вариант из найденных мест; маршрут подобран с учётом расстояния между точками. Перед поездкой проверьте часы работы и условия посещения.", address: venue.address, map: venue.map, lat: venue.lat, lon: venue.lon, hours: venue.hours, image_url: venue.image_url || null, source: venue.source || "OpenStreetMap", verification_status: venue.verification_status || null, is_approx: !!venue.is_approx });
        if (validCoordinates(venue)) routeAnchor = { lat: Number(venue.lat), lon: Number(venue.lon) };
      }
      if (items.length) fallbackDays.push(optimizeDayRoute({ date: day, items }, { lat: c.lat, lon: c.lon }));
    }
    if (fallbackDays.length) {
      const fallbackText = "ИИ-сервис временно не ответил, поэтому собрал проверенный запасной вариант без выдуманных мест. Часы работы и условия посещения лучше уточнить заранее.\n\n" + fallbackDays.map(day => day.date + "\n" + day.items.map((item: any, i: number) => (i + 1) + ". " + item.time + ": " + item.place + " — " + item.reason).join("\n")).join("\n\n");
      await logAdminSearch(db, { pairId: u.pair_id, tgId: u.tg_id, kind: "ai", city: pair.city, count: found.length, source: "rules_fallback", ok: true });
      return json({ source: "rules_fallback", weather: mo, dates: scheduledRestDays, forecastAvailable: restForecast.length > 0, places: found.slice(0, 8), plan: fallbackDays, text: fallbackText });
    }
    await logAdminSearch(db, { pairId: u.pair_id, tgId: u.tg_id, kind: "ai", city: pair.city, count: found.length, source: "rules", ok: false, error: "Все ИИ-провайдеры недоступны" });
    return json({ source: "rules", weather: mo, dates: scheduledRestDays, forecastAvailable: restForecast.length > 0, places: found.slice(0, 8), text: "Погода в " + (pair.city || "вашем городе") + ": " + mo + ". На ближайшие выходные: " + dateLabel + ". Нашёл " + found.length + " проверенных мест рядом, но не удалось составить план. Попробуйте обновить подборку позже." });
    } catch (e) {
      const message = e instanceof Error ? e.message : String(e);
      console.error("AI planner failed before response:", e);
      try { await logAdminSearch(db, { pairId: u.pair_id, tgId: u.tg_id, kind: "ai_runtime", city: "", count: 0, source: "runtime", ok: false, error: message.slice(0, 500) }); } catch (logError) { console.error("AI planner error log failed:", logError); }
      throw e;
    }
  }
  if (m === "GET" && path === "/notes") {
    const rows: any[] = (await db.prepare("SELECT id,title,due_at,completed,created_by,created_at,sent_at FROM notes WHERE pair_id=? ORDER BY completed ASC,due_at ASC,id DESC").bind(pairOf(u)).all()).results;
    return json(rows);
  }
  if (m === "POST" && path === "/notes") {
    const title = str(body.title, 160, true);
    const local = str(body.due_local, 16, true);
    if (local.length !== 16 || local[4] !== "-" || local[7] !== "-" || local[10] !== "T" || local[13] !== ":") throw new HttpErr(400, "Укажите корректные дату и время");
    const dueAt = Math.floor(Date.parse(local + ":00+04:00") / 1000);
    if (!Number.isFinite(dueAt) || dueAt <= Math.floor(Date.now()/1000) || dueAt > Math.floor(Date.now()/1000) + 366*86400) throw new HttpErr(400, "Выберите время в будущем, не дальше чем на год");
    const result = await db.prepare("INSERT INTO notes(pair_id,title,due_at,created_by) VALUES(?,?,?,?)").bind(pairOf(u),title,dueAt,u.tg_id).run();
    return json({ok:true,id:result.meta.last_row_id});
  }
  if (m === "PUT" && path.startsWith("/notes/") && Number.isSafeInteger(Number(path.slice(7))) && Number(path.slice(7)) > 0) {
    const id = Number(path.slice(7)), pid = pairOf(u);
    if (Object.prototype.hasOwnProperty.call(body, "title") || Object.prototype.hasOwnProperty.call(body, "due_local")) {
      const title = str(body.title, 160, true);
      const local = str(body.due_local, 16, true);
      if (local.length !== 16 || local[4] !== "-" || local[7] !== "-" || local[10] !== "T" || local[13] !== ":") throw new HttpErr(400, "Укажите корректные дату и время");
      const dueAt = Math.floor(Date.parse(local + ":00+04:00") / 1000);
      if (!Number.isFinite(dueAt) || dueAt <= Math.floor(Date.now()/1000) || dueAt > Math.floor(Date.now()/1000) + 366*86400) throw new HttpErr(400, "Выберите время в будущем, не дальше чем на год");
      const result = await db.prepare("UPDATE notes SET title=?,due_at=?,sent_at=NULL WHERE id=? AND pair_id=?").bind(title,dueAt,id,pid).run();
      if (!result.meta.changes) throw new HttpErr(404,"Заметка не найдена");
      await db.prepare("DELETE FROM note_deliveries WHERE note_id=?").bind(id).run();
    } else {
      const result = await db.prepare("UPDATE notes SET completed=? WHERE id=? AND pair_id=?").bind(body.completed ? 1 : 0,id,pid).run();
      if (!result.meta.changes) throw new HttpErr(404,"Заметка не найдена");
    }
    return json({ok:true});
  }
  if (m === "DELETE" && path.startsWith("/notes/") && Number.isSafeInteger(Number(path.slice(7))) && Number(path.slice(7)) > 0) {
    const result = await db.prepare("DELETE FROM notes WHERE id=? AND pair_id=?").bind(Number(path.slice(7)),pairOf(u)).run();
    if (!result.meta.changes) throw new HttpErr(404,"Заметка не найдена");
    return json({ok:true});
  }
  if (m === "GET" && path === "/budget") {
    const budget: any = await db.prepare("SELECT amount,currency FROM trip_budgets WHERE pair_id=?").bind(pairOf(u)).first();
    const expenses: any[] = (await db.prepare("SELECT id,day,title,category,amount,paid_by,created_at FROM trip_expenses WHERE pair_id=? ORDER BY day DESC,id DESC").bind(pairOf(u)).all()).results;
    return json({ budget: budget?.amount ?? null, currency: budget?.currency || "AZN", expenses });
  }
  if (m === "PUT" && path === "/budget") {
    const amount = body.amount === null || body.amount === "" ? null : num(body.amount);
    const currency = ["AZN","RUB","USD","EUR"].includes(body.currency) ? body.currency : "AZN";
    if (amount !== null && (amount < 0 || amount > 100000000)) throw new HttpErr(400,"Укажите корректный бюджет");
    await db.prepare("INSERT INTO trip_budgets(pair_id,amount,currency) VALUES(?,?,?) ON CONFLICT(pair_id) DO UPDATE SET amount=excluded.amount,currency=excluded.currency,updated_at=CURRENT_TIMESTAMP").bind(pairOf(u),amount,currency).run();
    return json({ok:true});
  }
  if (m === "POST" && path === "/expenses") {
    if (!isDay(body.day)) throw new HttpErr(400,"Некорректная дата");
    const title = str(body.title,120,true), category = ["transport","food","stay","tickets","shopping","other"].includes(body.category) ? body.category : "other", amount = num(body.amount);
    if (amount === null || amount <= 0 || amount > 10000000) throw new HttpErr(400,"Укажите сумму больше нуля");
    const result = await db.prepare("INSERT INTO trip_expenses(pair_id,day,title,category,amount,paid_by) VALUES(?,?,?,?,?,?)").bind(pairOf(u),body.day,title,category,amount,u.tg_id).run();
    const mate: any = await db.prepare("SELECT tg_id FROM users WHERE pair_id=? AND tg_id!=? AND notify=1").bind(u.pair_id,u.tg_id).first();
    if (mate) { const money: any = await db.prepare("SELECT currency FROM trip_budgets WHERE pair_id=?").bind(pairOf(u)).first(); await tgSend(env,mate.tg_id,"💳 "+u.name+" добавил(а) расход: "+title+" — "+amount+" "+(money?.currency || "AZN")+" ("+body.day+")."); }
    return json({ok:true,id:result.meta.last_row_id});
  }
  if (m === "DELETE" && path.startsWith("/expenses/") && Number.isSafeInteger(Number(path.slice(10))) && Number(path.slice(10)) > 0) {
    const result = await db.prepare("DELETE FROM trip_expenses WHERE id=? AND pair_id=?").bind(Number(path.slice(10)),pairOf(u)).run();
    if (!result.meta.changes) throw new HttpErr(404,"Расход не найден");
    return json({ok:true});
  }
  if (m === "GET" && path === "/plans") {
    const rows: any[] = (await db.prepare("SELECT * FROM plans WHERE pair_id=? ORDER BY day").bind(pairOf(u)).all()).results;
    for (const p of rows) p.votes = (await db.prepare("SELECT tg_id FROM votes WHERE plan_id=?").bind(p.id).all()).results.map((v: any) => v.tg_id);
    return json(rows);
  }
  if (m === "POST" && path === "/plans") {
    if (!isDay(body.day)) throw new HttpErr(400, "Некорректная дата");
    const title = str(body.title, 120, true), pid = pairOf(u), note = str(body.note, 1000);
    const existing: any = await db.prepare("SELECT id FROM plans WHERE pair_id=? AND day=? AND lower(trim(title))=lower(?) LIMIT 1").bind(pid,body.day,title).first();
    if (existing) return json({ ok: true, duplicate: true, id: Number(existing.id) });
    await db.prepare("INSERT INTO plans(pair_id,day,title,note,author) VALUES(?,?,?,?,?)").bind(pid, body.day, title, note, u.tg_id).run();
    const mate: any = await db.prepare("SELECT tg_id FROM users WHERE pair_id=? AND tg_id!=? AND notify=1").bind(u.pair_id, u.tg_id).first();
    if (mate) await tgSend(env, mate.tg_id, `🗓️ ${u.name} добавил(а) новый план на ${body.day}: «${title}». Откройте «Наши выходные», чтобы посмотреть и выбрать его.`);
    return json({ ok: true });
  }
  if (m === "PUT" && path.startsWith("/plans/") && Number.isSafeInteger(Number(path.slice(7))) && Number(path.slice(7)) > 0) {
    if (!isDay(body.day)) throw new HttpErr(400, "Некорректная дата");
    const title = str(body.title, 120, true);
    const note = str(body.note, 1000);
    const plan: any = await db.prepare("SELECT id,title,day FROM plans WHERE id=? AND pair_id=?").bind(Number(path.slice(7)),pairOf(u)).first();
    if (!plan) throw new HttpErr(404,"План не найден");
    await db.prepare("UPDATE plans SET day=?,title=?,note=?,status='proposed' WHERE id=? AND pair_id=?").bind(body.day,title,note,plan.id,pairOf(u)).run();
    await db.prepare("DELETE FROM votes WHERE plan_id=?").bind(plan.id).run();
    const mates: any[] = (await db.prepare("SELECT tg_id FROM users WHERE pair_id=? AND tg_id!=? AND notify=1").bind(u.pair_id,u.tg_id).all()).results;
    for (const mate of mates) await tgSend(env,mate.tg_id,`✏️ ${u.name} изменил(а) общий план: «${title}» на ${body.day}. Предыдущие голоса сброшены — выберите план заново.`);
    return json({ok:true});
  }
  if (m === "POST" && (g = path.match(/^\/plans\/(\d+)\/vote$/))) {
    const plan: any = await db.prepare("SELECT title,day FROM plans WHERE id=? AND pair_id=?").bind(g[1], pairOf(u)).first();
    if (!plan) throw new HttpErr(404, "План не найден");
    const existing: any = await db.prepare("SELECT 1 x FROM votes WHERE plan_id=? AND tg_id=?").bind(g[1], u.tg_id).first();
    if (existing) await db.prepare("DELETE FROM votes WHERE plan_id=? AND tg_id=?").bind(g[1], u.tg_id).run();
    else await db.prepare("INSERT OR IGNORE INTO votes VALUES(?,?)").bind(g[1], u.tg_id).run();
    const n: any = await db.prepare("SELECT COUNT(*) n FROM votes WHERE plan_id=?").bind(g[1]).first();
    await db.prepare("UPDATE plans SET status=? WHERE id=?").bind(n.n >= 2 ? "confirmed" : "proposed", g[1]).run();
    const mate: any = await db.prepare("SELECT tg_id FROM users WHERE pair_id=? AND tg_id!=? AND notify=1").bind(u.pair_id, u.tg_id).first();
    if (mate) {
      const notice = existing
        ? `↩️ ${u.name} отменил(а) свой выбор по плану «${plan.title}» на ${plan.day}. Сейчас выбрали: ${n.n} из 2.`
        : n.n >= 2
          ? `🎉 Отлично! ${u.name} тоже выбрал(а) план «${plan.title}» на ${plan.day}. Вы договорились!`
          : `👍 ${u.name} выбрал(а) план «${plan.title}» на ${plan.day}. Теперь ждём вашего решения.`;
      await tgSend(env, mate.tg_id, notice);
    }
    return json({ votes: n.n, selected: !existing });
  }
  if (m === "DELETE" && (g = path.match(/^\/plans\/(\d+)$/))) {
    const plan: any = await db.prepare("SELECT title,day FROM plans WHERE id=? AND pair_id=?").bind(g[1], pairOf(u)).first();
    if (!plan) throw new HttpErr(404, "План не найден");
    await db.prepare("DELETE FROM plans WHERE id=? AND pair_id=?").bind(g[1], pairOf(u)).run();
    const mate: any = await db.prepare("SELECT tg_id FROM users WHERE pair_id=? AND tg_id!=? AND notify=1").bind(u.pair_id, u.tg_id).first();
    if (mate) await tgSend(env, mate.tg_id, `🗑️ ${u.name} удалил(а) план «${plan.title}» на ${plan.day}.`);
    return json({ ok: true });
  }
  if (m === "GET" && path === "/favorites") return json((await db.prepare("SELECT * FROM favorites WHERE pair_id=?").bind(pairOf(u)).all()).results);
  if (m === "POST" && path === "/favorites") { await db.prepare("INSERT INTO favorites(pair_id,title,category,lat,lon) VALUES(?,?,?,?,?)").bind(pairOf(u), str(body.title, 120, true), str(body.category, 40), num(body.lat), num(body.lon)).run(); return json({ ok: true }); }
  // Original WishMap records; full original object is stored in description JSON and scoped to the couple.
  if (path === "/wishmap" || path.startsWith("/wishmap/")) {
    await db.prepare("CREATE TABLE IF NOT EXISTS wishmap_items (id INTEGER PRIMARY KEY AUTOINCREMENT, pair_id INTEGER NOT NULL, kind TEXT NOT NULL, title TEXT NOT NULL, description TEXT DEFAULT '', category TEXT DEFAULT '', target_date TEXT, image_url TEXT DEFAULT '', progress INTEGER NOT NULL DEFAULT 0, completed INTEGER NOT NULL DEFAULT 0, cost INTEGER NOT NULL DEFAULT 0, claimed INTEGER NOT NULL DEFAULT 0, created_by INTEGER, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP)").run();
    await db.prepare("CREATE INDEX IF NOT EXISTS idx_wishmap_pair_kind ON wishmap_items(pair_id,kind,created_at)").run();
    const pid = pairOf(u);
    const parseWishItem = (row: any) => { try { const value=JSON.parse(row.description || "{}"); return value && typeof value==="object" ? value : {title:row.title,description:String(row.description||""),category:row.category||"",target_date:row.target_date||null,image_url:row.image_url||"",progress:Number(row.progress)||0,completed:!!row.completed,cost:Number(row.cost)||0,claimed:!!row.claimed}; } catch { return {title:row.title,description:String(row.description||""),category:row.category||"",target_date:row.target_date||null,image_url:row.image_url||"",progress:Number(row.progress)||0,completed:!!row.completed,cost:Number(row.cost)||0,claimed:!!row.claimed}; } };
    const shapeWishRow = (row: any) => { const item=parseWishItem(row); return {...row,description:String(item.description ?? item.note ?? ""),item}; };
    if (m === "GET" && path === "/wishmap") return json((await db.prepare("SELECT * FROM wishmap_items WHERE pair_id=? ORDER BY created_at DESC,id DESC").bind(pid).all()).results.map(shapeWishRow));
    if (m === "POST" && path === "/wishmap") {
      const kind = str(body.kind, 20, true);
      if (!["wish","memory","place","task","reward","gift"].includes(kind)) throw new HttpErr(400, "Неизвестный тип записи");
      const source = body.item && typeof body.item === "object" ? body.item : body;
      const item = {...source};
      item.title = str(item.title || item.text, 120, true);
      item.description = str(item.description ?? item.note, 1000);
      item.category = str(item.category, 60);
      item.target_date = isDay(item.target_date) ? item.target_date : null;
      item.image_url = str(item.image_url, 2000);
      item.progress = Math.max(0,Math.min(100,Math.round(Number(item.progress)||0)));
      item.completed = !!item.completed;
      item.cost = Math.max(0,Math.min(1000000,Math.round(Number(item.cost)||0)));
      item.claimed = !!item.claimed;
      const payload = JSON.stringify(item);
      if (payload.length > 180000) throw new HttpErr(413, "Запись слишком большая. Уменьшите размер фотографии.");
      const r = await db.prepare("INSERT INTO wishmap_items(pair_id,kind,title,description,category,target_date,image_url,progress,completed,cost,claimed,created_by) VALUES(?,?,?,?,?,?,?,?,?,?,?,?)").bind(pid,kind,item.title,payload,item.category,item.target_date,item.image_url,item.progress,item.completed?1:0,item.cost,item.claimed?1:0,u.tg_id).run();
      return json({ok:true,id:r.meta.last_row_id});
    }
    if (m === "PUT" && (g = path.match(/^\/wishmap\/(\d+)$/))) {
      const id = Number(g[1]), row: any = await db.prepare("SELECT * FROM wishmap_items WHERE id=? AND pair_id=?").bind(id,pid).first();
      if (!row) throw new HttpErr(404,"Запись не найдена");
      const current=parseWishItem(row), patch=body.item && typeof body.item === "object" ? body.item : body;
      const item={...current,...patch};
      item.title=str(item.title || item.text || row.title,120,true);
      item.description=str(item.description ?? item.note,1000);
      item.category=str(item.category ?? row.category,60);
      item.target_date=isDay(item.target_date)?item.target_date:null;
      item.image_url=str(item.image_url ?? row.image_url,2000);
      item.progress=Math.max(0,Math.min(100,Math.round(Number(item.progress ?? row.progress)||0)));
      item.completed=!!(item.completed ?? row.completed);
      item.cost=Math.max(0,Math.min(1000000,Math.round(Number(item.cost ?? row.cost)||0)));
      item.claimed=!!(item.claimed ?? row.claimed);
      const payload=JSON.stringify(item);
      if(payload.length>180000)throw new HttpErr(413,"Запись слишком большая. Уменьшите размер фотографии.");
      await db.prepare("UPDATE wishmap_items SET title=?,description=?,category=?,target_date=?,image_url=?,progress=?,completed=?,cost=?,claimed=? WHERE id=? AND pair_id=?").bind(item.title,payload,item.category,item.target_date,item.image_url,item.progress,item.completed?1:0,item.cost,item.claimed?1:0,id,pid).run();
      return json({ok:true});
    }
    if (m === "DELETE" && (g = path.match(/^\/wishmap\/(\d+)$/))) {
      await db.prepare("DELETE FROM wishmap_items WHERE id=? AND pair_id=?").bind(Number(g[1]),pid).run();
      return json({ok:true});
    }
  }
  if (m === "GET" && path === "/memories") {
    const memories: any[] = (await db.prepare("SELECT * FROM memories WHERE pair_id=? ORDER BY day DESC,id DESC").bind(pairOf(u)).all()).results;
    for (const memory of memories) {
      memory.attachments = (await db.prepare("SELECT id,kind,mime_type,access_key,caption FROM memory_attachments WHERE memory_id=? AND pair_id=? ORDER BY id").bind(memory.id,pairOf(u)).all()).results.map((a:any)=>({...a,url:"/memory-media/"+a.access_key}));
    }
    return json(memories);
  }
  if (m === "POST" && path === "/memories") {
    const rt = Number(body.rating), photo = str(body.photo, 180000);
    if (!isDay(body.day) || !(rt >= 1 && rt <= 5)) throw new HttpErr(400, "Некорректные данные");
    if (photo && !photo.startsWith("data:image/") && !/^https:\/\//i.test(photo)) throw new HttpErr(400, "Для фотографии укажите ссылку HTTPS или загрузите файл");
    await db.prepare("INSERT INTO memories(pair_id,title,day,rating,comment,place,photo) VALUES(?,?,?,?,?,?,?)").bind(pairOf(u), str(body.title, 120, true), body.day, rt, str(body.comment, 1000), str(body.place,120), photo).run(); return json({ ok: true });
  }
  if (m === "PUT" && (g = path.match(/^\/memories\/(\d+)$/))) {
    const id=Number(g[1]), rt=Number(body.rating), photo=str(body.photo,180000);
    if(!isDay(body.day)||!(rt>=1&&rt<=5))throw new HttpErr(400,"Некорректные данные");
    if(photo&&!photo.startsWith("data:image/")&&!/^https:\/\//i.test(photo))throw new HttpErr(400,"Некорректная фотография");
    const result=await db.prepare("UPDATE memories SET title=?,day=?,rating=?,comment=?,place=?,photo=? WHERE id=? AND pair_id=?").bind(str(body.title,120,true),body.day,rt,str(body.comment,1000),str(body.place,120),photo,id,pairOf(u)).run();
    if(!result.meta.changes)throw new HttpErr(404,"Воспоминание не найдено");
    return json({ok:true});
  }
  if (m === "DELETE" && (g = path.match(/^\/memories\/(\d+)$/))) {
    await db.prepare("DELETE FROM memory_attachments WHERE memory_id=? AND pair_id=?").bind(Number(g[1]),pairOf(u)).run();
    const result = await db.prepare("DELETE FROM memories WHERE id=? AND pair_id=?").bind(Number(g[1]),pairOf(u)).run();
    if (!result.meta.changes) throw new HttpErr(404,"Воспоминание не найдено");
    return json({ok:true});
  }
  if (m === "GET" && path === "/place-reviews") return json((await db.prepare("SELECT * FROM place_reviews WHERE pair_id=? ORDER BY updated_at DESC,id DESC").bind(pairOf(u)).all()).results);
  if (m === "POST" && path === "/place-reviews") {
    const rating=Number(body.rating), name=str(body.name,120,true), city=str(body.city,100), address=str(body.address,200), comment=str(body.comment,1000);
    if(!Number.isInteger(rating)||rating<1||rating>10)throw new HttpErr(400,"Оценка должна быть от 1 до 10");
    const existing:any=await db.prepare("SELECT id FROM place_reviews WHERE pair_id=? AND lower(name)=lower(?) AND lower(city)=lower(?) AND lower(address)=lower(?)").bind(pairOf(u),name,city,address).first();
    if(existing) await db.prepare("UPDATE place_reviews SET rating=?,comment=?,updated_at=CURRENT_TIMESTAMP,created_by=? WHERE id=? AND pair_id=?").bind(rating,comment,u.tg_id,existing.id,pairOf(u)).run();
    else await db.prepare("INSERT INTO place_reviews(pair_id,name,city,address,rating,comment,created_by) VALUES(?,?,?,?,?,?,?)").bind(pairOf(u),name,city,address,rating,comment,u.tg_id).run();
    return json({ok:true,updated:!!existing});
  }
  if (m === "DELETE" && (g=path.match(/^\/place-reviews\/(\d+)$/))) {
    const result=await db.prepare("DELETE FROM place_reviews WHERE id=? AND pair_id=?").bind(Number(g[1]),pairOf(u)).run();
    if(!result.meta.changes)throw new HttpErr(404,"Оценка не найдена");
    return json({ok:true});
  }
  if (m === "GET" && path === "/important-dates") return json((await db.prepare("SELECT * FROM important_dates WHERE pair_id=? ORDER BY event_date,id").bind(pairOf(u)).all()).results);
  if (m === "POST" && path === "/important-dates") {
    if (!isDay(body.event_date)) throw new HttpErr(400,"Укажите корректную дату");
    const title=str(body.title,120,true), remind=Math.max(0,Math.min(30,Number(body.remind_days)||0)), pid=pairOf(u), repeat=body.repeat_yearly?1:0;
    const existing:any=await db.prepare("SELECT id FROM important_dates WHERE pair_id=? AND event_date=? AND repeat_yearly=? AND lower(trim(title))=lower(?) LIMIT 1").bind(pid,body.event_date,repeat,title).first();
    if(existing)return json({ok:true,duplicate:true,id:Number(existing.id)});
    const result=await db.prepare("INSERT INTO important_dates(pair_id,title,event_date,repeat_yearly,remind_days,created_by) VALUES(?,?,?,?,?,?)").bind(pid,title,body.event_date,repeat,remind,u.tg_id).run();
    return json({ok:true,id:result.meta.last_row_id});
  }
  if (m === "PUT" && (g=path.match(/^\/important-dates\/(\d+)$/))) {
    if(!isDay(body.event_date))throw new HttpErr(400,"Укажите корректную дату");
    const remind=Math.max(0,Math.min(30,Number(body.remind_days)||0)),id=Number(g[1]),pid=pairOf(u);
    const owned=await db.prepare("SELECT id FROM important_dates WHERE id=? AND pair_id=?").bind(id,pid).first();
    if(!owned)throw new HttpErr(404,"Дата не найдена");
    await db.prepare("UPDATE important_dates SET title=?,event_date=?,repeat_yearly=?,remind_days=? WHERE id=? AND pair_id=?").bind(str(body.title,120,true),body.event_date,body.repeat_yearly?1:0,remind,id,pid).run();
    await db.prepare("CREATE TABLE IF NOT EXISTS reminder_log (pair_id INTEGER NOT NULL,tg_id INTEGER NOT NULL,day TEXT NOT NULL,kind TEXT NOT NULL,sent_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,PRIMARY KEY(pair_id,tg_id,day,kind))").run();
    await db.prepare("DELETE FROM reminder_log WHERE pair_id=? AND kind=?").bind(pid,"important_date_"+id).run();
    return json({ok:true});
  }
  if (m === "DELETE" && (g=path.match(/^\/important-dates\/(\d+)$/))) {
    const result=await db.prepare("DELETE FROM important_dates WHERE id=? AND pair_id=?").bind(Number(g[1]),pairOf(u)).run();
    if(!result.meta.changes)throw new HttpErr(404,"Дата не найдена");
    return json({ok:true});
  }
  if (m === "GET" && path === "/polls") {
    const rows:any[]=(await db.prepare("SELECT * FROM couple_polls WHERE pair_id=? AND active=1 ORDER BY id DESC").bind(pairOf(u)).all()).results;
    for(const poll of rows){poll.options=JSON.parse(poll.options_json||"[]");poll.votes=(await db.prepare("SELECT tg_id,option_index FROM couple_poll_votes WHERE poll_id=?").bind(poll.id).all()).results;}
    return json(rows);
  }
  if (m === "POST" && path === "/polls") {
    const question=str(body.question,180,true), options=Array.isArray(body.options)?body.options.map((x:any)=>str(x,100,true)).filter(Boolean):[];
    const unique=[...new Set(options)];
    if(unique.length<2||unique.length>5)throw new HttpErr(400,"Добавьте от двух до пяти разных вариантов");
    const result=await db.prepare("INSERT INTO couple_polls(pair_id,question,options_json,created_by) VALUES(?,?,?,?)").bind(pairOf(u),question,JSON.stringify(unique),u.tg_id).run();
    return json({ok:true,id:result.meta.last_row_id});
  }
  if (m === "POST" && (g=path.match(/^\/polls\/(\d+)\/vote$/))) {
    const id=Number(g[1]), option=Number(body.option_index);
    const poll:any=await db.prepare("SELECT options_json FROM couple_polls WHERE id=? AND pair_id=? AND active=1").bind(id,pairOf(u)).first();
    if(!poll)throw new HttpErr(404,"Опрос не найден");
    const options=JSON.parse(poll.options_json||"[]");
    if(!Number.isInteger(option)||option<0||option>=options.length)throw new HttpErr(400,"Выберите вариант из списка");
    await db.prepare("INSERT INTO couple_poll_votes(poll_id,tg_id,option_index) VALUES(?,?,?) ON CONFLICT(poll_id,tg_id) DO UPDATE SET option_index=excluded.option_index").bind(id,u.tg_id,option).run();
    return json({ok:true});
  }
  if (m === "DELETE" && (g=path.match(/^\/polls\/(\d+)$/))) {
    const owned:any=await db.prepare("SELECT id FROM couple_polls WHERE id=? AND pair_id=?").bind(Number(g[1]),pairOf(u)).first();
    if(!owned)throw new HttpErr(404,"Опрос не найден");
    await db.prepare("DELETE FROM couple_poll_votes WHERE poll_id=?").bind(Number(g[1])).run();
    await db.prepare("DELETE FROM couple_polls WHERE id=? AND pair_id=?").bind(Number(g[1]),pairOf(u)).run();
    return json({ok:true});
  }
  if (m === "GET" && path === "/checklist") return json((await db.prepare("SELECT * FROM trip_checklist WHERE pair_id=? ORDER BY completed ASC,id DESC").bind(pairOf(u)).all()).results);
  if (m === "POST" && path === "/checklist") {
    const title=str(body.title,160,true);
    const result=await db.prepare("INSERT INTO trip_checklist(pair_id,title,created_by) VALUES(?,?,?)").bind(pairOf(u),title,u.tg_id).run();
    return json({ok:true,id:result.meta.last_row_id});
  }
  if (m === "PUT" && (g=path.match(/^\/checklist\/(\d+)$/))) {
    const result=await db.prepare("UPDATE trip_checklist SET completed=? WHERE id=? AND pair_id=?").bind(body.completed?1:0,Number(g[1]),pairOf(u)).run();
    if(!result.meta.changes)throw new HttpErr(404,"Пункт списка не найден");
    return json({ok:true});
  }
  if (m === "DELETE" && (g=path.match(/^\/checklist\/(\d+)$/))) {
    const result=await db.prepare("DELETE FROM trip_checklist WHERE id=? AND pair_id=?").bind(Number(g[1]),pairOf(u)).run();
    if(!result.meta.changes)throw new HttpErr(404,"Пункт списка не найден");
    return json({ok:true});
  }
  if (m === "PUT" && (g = path.match(/^\/notify\/([01])$/))) { await db.prepare("UPDATE users SET notify=? WHERE tg_id=?").bind(Number(g[1]), u.tg_id).run(); return json({ ok: true }); }
  throw new HttpErr(404, "Не найдено");
}

async function tgSetMenuButton(env: Env, chat: number): Promise<boolean> {
  try {
    const r = await fetch(`https://api.telegram.org/bot${env.BOT_TOKEN}/setChatMenuButton`, {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        chat_id: chat,
        menu_button: { type: "web_app", text: "Открыть приложение", web_app: { url: env.WEBAPP_URL } }
      })
    });
    if (!r.ok) return false;
    const data: any = await r.json();
    return data.ok === true;
  } catch { return false; }
}

async function tgSetCommands(env: Env, chat: number): Promise<boolean> {
  try {
    const r = await fetch(`https://api.telegram.org/bot${env.BOT_TOKEN}/setMyCommands`, {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        scope: { type: "chat", chat_id: chat },
        commands: [
          { command: "start", description: "Начать работу с ботом" },
          { command: "help", description: "Как пользоваться помощником" },
          { command: "plan", description: "Посмотреть наши ближайшие планы" },
          { command: "ideas", description: "Подобрать идею для выходного" },
          { command: "movie", description: "Что посмотреть вечером?" },
          { command: "linkchat", description: "Подключить общий чат пары" }
        ]
      })
    });
    if (!r.ok) return false;
    const data: any = await r.json();
    return data.ok === true;
  } catch { return false; }
}

function normalizeTelegramNewlines(text: string): string {
  return String(text || "")
    .replace(/\\r\\n/g, "\n")
    .replace(/\\n/g, "\n")
    .replace(/\\r/g, "\n")
    .replace(/\r\n?/g, "\n");
}

function formatTelegramText(text: string): string {
  return normalizeTelegramNewlines(text)
    .replace(/([.!?])(?:[ \t]+)(?=(?:[А-ЯЁA-Z«„“0-9]))/g, "$1\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function telegramHtml(text: string): string {
  return escapeTelegramHtml(formatTelegramText(text))
    .replace(/\*\*(.+?)\*\*/gs, "<b>$1</b>");
}

async function tgChatAction(env: Env, chat: number, action: string = "typing"): Promise<void> {
  try {
    await fetch(`https://api.telegram.org/bot${env.BOT_TOKEN}/sendChatAction`, {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ chat_id: chat, action })
    });
  } catch (error) { console.warn("Telegram chat action failed", error); }
}

async function tgSend(env: Env, chat: number, text: string, markup?: unknown): Promise<boolean> {
  try {
    const r = await fetch(`https://api.telegram.org/bot${env.BOT_TOKEN}/sendMessage`, {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ chat_id: chat, text: telegramHtml(text), parse_mode: "HTML", reply_markup: markup })
    });
    if (!r.ok) return false;
    const data: any = await r.json();
    return data.ok === true;
  } catch { return false; }
}


async function tgDeleteMessage(env: Env, chat: number, messageId: number): Promise<boolean> {
  if (!Number.isFinite(messageId) || messageId <= 0) return false;
  try {
    const r = await fetch(`https://api.telegram.org/bot${env.BOT_TOKEN}/deleteMessage`, {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ chat_id: chat, message_id: messageId })
    });
    const data: any = await r.json();
    return r.ok && data.ok === true;
  } catch (error) { console.warn("Telegram menu message deletion failed", error); return false; }
}

async function tgChatSend(env: Env, chat: number, text: string, replyTo?: number, parseMode?: "HTML") {
  try {
    const r = await fetch(`https://api.telegram.org/bot${env.BOT_TOKEN}/sendMessage`, {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ chat_id: chat, text: (parseMode === "HTML" ? formatTelegramText(text) : telegramHtml(text)).slice(0, 3900), parse_mode: "HTML", ...(replyTo ? { reply_parameters: { message_id: replyTo, allow_sending_without_reply: true } } : {}) })
    });
    return r.ok && (await r.json() as any).ok === true;
  } catch { return false; }
}

async function transcribeTelegramVoice(env: Env, voice: any): Promise<string> {
  if (!env.OPENAI_API_KEY) throw new Error("Распознавание голосовых пока не настроено: нужен ключ OpenAI для транскрибации.");
  const fileId = String(voice?.file_id || "");
  const fileSize = Number(voice?.file_size || 0);
  const duration = Number(voice?.duration || 0);
  if (!fileId) throw new Error("Не удалось получить голосовое сообщение.");
  if (duration > 180) throw new Error("Голосовое длиннее трёх минут. Отправьте, пожалуйста, короткую запись.");
  if (fileSize > 20 * 1024 * 1024) throw new Error("Файл слишком большой для распознавания.");
  const fileInfoResponse = await fetch(`https://api.telegram.org/bot${env.BOT_TOKEN}/getFile?file_id=${encodeURIComponent(fileId)}`);
  if (!fileInfoResponse.ok) throw new Error("Telegram не смог подготовить голосовое сообщение.");
  const fileInfo: any = await fileInfoResponse.json();
  const filePath = fileInfo?.result?.file_path;
  if (!fileInfo?.ok || !filePath) throw new Error("Не удалось получить файл голосового сообщения.");
  const audioResponse = await fetch(`https://api.telegram.org/file/bot${env.BOT_TOKEN}/${filePath}`);
  if (!audioResponse.ok) throw new Error("Не удалось скачать голосовое сообщение из Telegram.");
  const audioBlob = await audioResponse.blob();
  if (audioBlob.size > 20 * 1024 * 1024) throw new Error("Файл слишком большой для распознавания.");
  const form = new FormData();
  const suppliedName = String(voice?.file_name || "").replace(/[^a-z0-9._-]/gi, "_").slice(0, 100);
  const mimeType = String(voice?.mime_type || audioBlob.type || "audio/ogg");
  const extension = suppliedName.includes(".") ? suppliedName.split(".").pop() : (mimeType.includes("mpeg") ? "mp3" : mimeType.includes("mp4") ? "m4a" : "ogg");
  form.append("file", new File([audioBlob], suppliedName || `telegram-audio.${extension}`, { type: mimeType }));
  form.append("model", "gpt-4o-mini-transcribe");
  form.append("language", "ru");
  form.append("prompt", "Русская разговорная речь. Темы: планы пары, выходные, даты, время, места, кафе, прогулки, напоминания.");
  const response = await fetch("https://api.openai.com/v1/audio/transcriptions", {
    method: "POST", headers: { Authorization: `Bearer ${env.OPENAI_API_KEY}` }, body: form, signal: AbortSignal.timeout(45000)
  });
  if (!response.ok) {
    const detail = await response.text().catch(() => "");
    console.warn("Voice transcription failed", response.status, detail.slice(0, 400));
    throw new Error(response.status === 401 ? "Ключ распознавания недействителен. Проверьте OPENAI_API_KEY." : "Не получилось распознать голосовое. Попробуйте ещё раз или отправьте текстом.");
  }
  const result: any = await response.json();
  const transcript = String(result?.text || "").trim();
  if (!transcript) throw new Error("В голосовом не удалось разобрать речь. Попробуйте записать ещё раз.");
  return transcript.slice(0, 1500);
}

function tgCode() {
  const bytes = crypto.getRandomValues(new Uint8Array(4));
  return String(((bytes[0] << 24) | (bytes[1] << 16) | (bytes[2] << 8) | bytes[3]) >>> 0).slice(0, 8).padStart(8, "0");
}

async function createChatLinkCode(env: Env, tgId: number) {
  const user: any = await env.DB.prepare("SELECT pair_id FROM users WHERE tg_id=?").bind(tgId).first();
  if (!user?.pair_id) return null;
  await env.DB.prepare("DELETE FROM chat_link_codes WHERE created_by=? OR expires_at<?").bind(tgId, Math.floor(Date.now()/1000)).run();
  let code = "";
  for (let i=0;i<4;i++) {
    const candidate = tgCode();
    try {
      await env.DB.prepare("INSERT INTO chat_link_codes(code,pair_id,created_by,expires_at) VALUES(?,?,?,?)")
        .bind(candidate,user.pair_id,tgId,Math.floor(Date.now()/1000)+600).run();
      code = candidate; break;
    } catch { /* retry a rare collision */ }
  }
  return code ? { code, pairId: user.pair_id } : null;
}


async function chatAssistantReply(env: Env, chatId: number | string, pairId: number, tgId: number, userName: string, question: string): Promise<string> {
  const db = env.DB;
  const parsedReview = extractPlaceReview(question);
  if (parsedReview) {
    const existing:any=await db.prepare("SELECT id FROM place_reviews WHERE pair_id=? AND lower(name)=lower(?) AND lower(city)=lower(?) AND lower(address)=lower(?)").bind(pairId,parsedReview.name,parsedReview.city,parsedReview.address).first();
    if(existing) await db.prepare("UPDATE place_reviews SET rating=?,comment=?,updated_at=CURRENT_TIMESTAMP,created_by=? WHERE id=? AND pair_id=?").bind(parsedReview.rating,parsedReview.comment,tgId,existing.id,pairId).run();
    else await db.prepare("INSERT INTO place_reviews(pair_id,name,city,address,rating,comment,created_by) VALUES(?,?,?,?,?,?,?)").bind(pairId,parsedReview.name,parsedReview.city,parsedReview.address,parsedReview.rating,parsedReview.comment,tgId).run();
    const reply="Сохранила вашу оценку: «"+parsedReview.name+"» — "+parsedReview.rating+"/10"+(parsedReview.comment?". "+parsedReview.comment:"")+". Буду учитывать её, когда буду советовать места.";
    await db.prepare("INSERT INTO chat_messages(chat_id,pair_id,tg_id,role,content) VALUES(?,?,?,'user',?)").bind(String(chatId),pairId,tgId,question.slice(0,1500)).run();
    await db.prepare("INSERT INTO chat_messages(chat_id,pair_id,tg_id,role,content) VALUES(?,?,?,'assistant',?)").bind(String(chatId),pairId,0,reply).run();
    return reply;
  }
  await db.prepare("CREATE TABLE IF NOT EXISTS couple_preferences (id INTEGER PRIMARY KEY AUTOINCREMENT, pair_id INTEGER NOT NULL, kind TEXT NOT NULL, value TEXT NOT NULL, created_by INTEGER, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP, UNIQUE(pair_id,kind,value))").run();
  await db.prepare("CREATE TABLE IF NOT EXISTS couple_preference_signals (id INTEGER PRIMARY KEY AUTOINCREMENT, pair_id INTEGER NOT NULL, kind TEXT NOT NULL, scope TEXT NOT NULL, value TEXT NOT NULL, created_by INTEGER NOT NULL, author_name TEXT NOT NULL DEFAULT '', hits INTEGER NOT NULL DEFAULT 1, first_seen TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP, last_seen TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP, last_counted_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP, UNIQUE(pair_id,kind,scope,value,created_by))").run();
  await db.prepare("CREATE TABLE IF NOT EXISTS couple_preference_signal_rollups (id INTEGER PRIMARY KEY AUTOINCREMENT, pair_id INTEGER NOT NULL, kind TEXT NOT NULL, scope TEXT NOT NULL, signal_key TEXT NOT NULL, value TEXT NOT NULL, created_by INTEGER NOT NULL, author_name TEXT NOT NULL DEFAULT '', hits INTEGER NOT NULL DEFAULT 1, first_seen TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP, last_seen TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP, last_counted_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP, UNIQUE(pair_id,kind,scope,signal_key,created_by))").run();
  await db.prepare("CREATE TABLE IF NOT EXISTS couple_decision_history (id INTEGER PRIMARY KEY AUTOINCREMENT, pair_id INTEGER NOT NULL, event TEXT NOT NULL, option TEXT NOT NULL, reason TEXT NOT NULL, created_by INTEGER NOT NULL, author_name TEXT NOT NULL, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP)").run();
  const historyEvent = extractCoupleHistoryEvent(question);
  if (historyEvent) {
    await db.prepare("INSERT INTO couple_decision_history(pair_id,event,option,reason,created_by,author_name) VALUES(?,?,?,?,?,?)")
      .bind(pairId,historyEvent.event,historyEvent.option,historyEvent.reason,tgId,String(userName||"Участник").trim().slice(0,60)).run();
    await db.prepare("DELETE FROM couple_decision_history WHERE pair_id=? AND id NOT IN (SELECT id FROM couple_decision_history WHERE pair_id=? ORDER BY created_at DESC,id DESC LIMIT 40)").bind(pairId,pairId).run();
  }
  const capturedPreference = extractCouplePreference(question);
  const implicitSignal = capturedPreference ? null : extractImplicitCoupleSignal(question);
  if (implicitSignal) {
    const signalValue = implicitSignal.value.replace(/\\s+/g," ").trim().toLocaleLowerCase("ru");
    const signalKey = normalizeImplicitSignalKey(signalValue);
    await db.prepare(`INSERT INTO couple_preference_signal_rollups(pair_id,kind,scope,signal_key,value,created_by,author_name)
      VALUES(?,?,?,?,?,?,?)
      ON CONFLICT(pair_id,kind,scope,signal_key,created_by) DO UPDATE SET
        hits=CASE WHEN datetime(last_counted_at)<=datetime('now','-6 hours') THEN hits+1 ELSE hits END,
        value=excluded.value,
        last_seen=CURRENT_TIMESTAMP,
        last_counted_at=CASE WHEN datetime(last_counted_at)<=datetime('now','-6 hours') THEN CURRENT_TIMESTAMP ELSE last_counted_at END,
        author_name=excluded.author_name`)
      .bind(pairId,implicitSignal.kind,implicitSignal.scope,signalKey,signalValue,tgId,String(userName||"Участник").trim().slice(0,60)).run();
    await db.prepare("DELETE FROM couple_preference_signal_rollups WHERE pair_id=? AND id NOT IN (SELECT id FROM couple_preference_signal_rollups WHERE pair_id=? ORDER BY last_seen DESC,id DESC LIMIT 80)").bind(pairId,pairId).run();
  }
  if (capturedPreference) {
    if (capturedPreference.kind === "budget") await db.prepare("DELETE FROM couple_preferences WHERE pair_id=? AND kind='budget'").bind(pairId).run();
    await db.prepare("INSERT OR IGNORE INTO couple_preferences(pair_id,kind,value,created_by) VALUES(?,?,?,?)").bind(pairId,capturedPreference.kind,capturedPreference.value,tgId).run();
    if (capturedPreference.kind === "decision") {
      await db.prepare("DELETE FROM couple_preferences WHERE pair_id=? AND kind='decision' AND id NOT IN (SELECT id FROM couple_preferences WHERE pair_id=? AND kind='decision' ORDER BY created_at DESC,id DESC LIMIT 10)").bind(pairId,pairId).run();
    }
    await db.prepare("DELETE FROM couple_preferences WHERE pair_id=? AND id NOT IN (SELECT id FROM couple_preferences WHERE pair_id=? ORDER BY created_at DESC,id DESC LIMIT 60)").bind(pairId,pairId).run();
    const labels: Record<string,string> = {like:"Нравится",dislike:"Не нравится",visited:"Уже посещали",budget:"Бюджет",avoid:"Не предлагать",decision:"Договорённость пары"};
    const author = String(userName || "Участник").trim().slice(0,60);
    const savedBy = author ? " (со слов: " + author + ")" : "";
    const confirmation = capturedPreference.kind === "decision"
      ? "Сохранила вашу договорённость: «" + capturedPreference.value + "». Это заметка о решении, сама по себе она не меняет календарь или планы."
      : "Запомнила для ваших общих рекомендаций: «" + labels[capturedPreference.kind] + " — " + capturedPreference.value + "»" + savedBy + ". Буду учитывать это дальше.";
    return confirmation;
  }
  const pair: any = await db.prepare("SELECT city,start_date,lat,lon FROM pairs WHERE id=?").bind(pairId).first();
  if (!pair) return "Не удалось найти ваше общее пространство. Переподключите чат командой /linkchat.";
  await db.prepare("CREATE TABLE IF NOT EXISTS wishmap_items (id INTEGER PRIMARY KEY AUTOINCREMENT, pair_id INTEGER NOT NULL, kind TEXT NOT NULL, title TEXT NOT NULL, description TEXT DEFAULT '', category TEXT DEFAULT '', target_date TEXT, image_url TEXT DEFAULT '', progress INTEGER NOT NULL DEFAULT 0, completed INTEGER NOT NULL DEFAULT 0, cost INTEGER NOT NULL DEFAULT 0, claimed INTEGER NOT NULL DEFAULT 0, created_by INTEGER, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP)").run();
  const todayParts = new Intl.DateTimeFormat("en-CA",{timeZone:"Asia/Baku",year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(new Date());
  const part=(type:string)=>todayParts.find(x=>x.type===type)?.value||"";
  const today = part("year")+"-"+part("month")+"-"+part("day");
  const [plans, notes, dates, memories, recent, preferences, preferenceSignals, placeReviews, sharedWishes] = await Promise.all([
    db.prepare("SELECT day,title,note,status FROM plans WHERE pair_id=? AND day>=? ORDER BY day LIMIT 20").bind(pairId,today).all(),
    db.prepare("SELECT title,due_at,completed FROM notes WHERE pair_id=? AND completed=0 ORDER BY due_at LIMIT 8").bind(pairId).all(),
    db.prepare("SELECT title,event_date,repeat_yearly FROM important_dates WHERE pair_id=? ORDER BY event_date LIMIT 8").bind(pairId).all(),
    db.prepare("SELECT title,place,day,rating,comment FROM memories WHERE pair_id=? ORDER BY day DESC LIMIT 12").bind(pairId).all(),
    db.prepare("SELECT cm.role,cm.content,cm.tg_id,u.name AS author_name FROM chat_messages cm LEFT JOIN users u ON u.tg_id=cm.tg_id WHERE cm.chat_id=? ORDER BY cm.id DESC LIMIT 24").bind(String(chatId)).all(),
    db.prepare("SELECT cp.kind,cp.value,cp.created_by,cp.created_at,u.name AS author_name FROM couple_preferences cp LEFT JOIN users u ON u.tg_id=cp.created_by WHERE cp.pair_id=? ORDER BY cp.created_at DESC,cp.id DESC LIMIT 60").bind(pairId).all(),
    db.prepare("SELECT kind,scope,signal_key,value,created_by,author_name,hits,first_seen,last_seen FROM couple_preference_signal_rollups WHERE pair_id=? ORDER BY last_seen DESC,id DESC LIMIT 40").bind(pairId).all(),
    db.prepare("SELECT name,city,address,rating,comment FROM place_reviews WHERE pair_id=? ORDER BY updated_at DESC,id DESC LIMIT 60").bind(pairId).all(),
    db.prepare("SELECT kind,title,description,category,target_date,progress,completed,cost,created_at FROM wishmap_items WHERE pair_id=? ORDER BY created_at DESC,id DESC LIMIT 40").bind(pairId).all()
  ]);
  const wishContext = (sharedWishes.results as any[]).map((row:any) => {
    let item:any = {};
    try { item = JSON.parse(String(row.description || "{}")); } catch { item = {}; }
    return {
      type: row.kind,
      title: row.title || item.title || item.text || "Без названия",
      details: item.note || item.description || "",
      category: item.cat || item.category || row.category || "",
      target_date: item.due || item.targetDate || row.target_date || null,
      progress_percent: Math.max(0,Math.min(100,Number(item.prog ?? item.progress ?? row.progress ?? 0))),
      completed: Boolean(item.done || item.completed || Number(row.completed)===1),
      comments: Array.isArray(item.comments) ? item.comments.slice(-5).map((c:any)=>({author:String(c.a||""),text:String(c.t||"")})) : [],
      created_at: row.created_at || null
    };
  });
  const history = (recent.results as any[]).reverse().map(x=>{
    const role=x.role==="assistant"?"assistant":"user";
    let content=String(x.content).slice(0,1200);
    if(role==="user" && Number(x.tg_id)!==0){
      const author=String(x.author_name||"Участник").trim().slice(0,60);
      // Older group context entries already contain "Имя: текст"; avoid adding the name twice.
      if(author && !/^[^:\\n]{1,60}:\\s/.test(content)) content=author+": "+content;
    }
    return {role,content};
  });
  const todayUtc = Date.UTC(Number(today.slice(0,4)),Number(today.slice(5,7))-1,Number(today.slice(8,10)));
  const calendar = await status(env,pairId,pair.start_date||"2026-12-09",Array.from({length:14},(_,i)=>Math.floor(todayUtc/86400000)+i));
  const planRows = plans.results as any[];
  const calendarWithPlans = calendar.map((day:any)=>({
    ...day,
    weekday:new Intl.DateTimeFormat("ru-RU",{timeZone:"Asia/Baku",weekday:"long"}).format(new Date(day.day+"T12:00:00+04:00")),
    plans:planRows.filter(p=>p.day===day.day).map(p=>({title:p.title,status:p.status,note:p.note||""}))
  }));
  const freeDays = calendarWithPlans.filter((day:any)=>day.status==="rest"&&day.plans.length===0);
  const workDays = calendarWithPlans.filter((day:any)=>day.status==="work");
  const plannedDays = calendarWithPlans.filter((day:any)=>day.plans.length>0);
  let forecast: any = null, forecastRaw: any = null, hourlyForecast: any[] = [];
  if(pair.lat!=null && pair.lon!=null){
    try{
      forecastRaw=await weather(Number(pair.lat),Number(pair.lon));
      forecast=(forecastRaw.daily?.time||[]).slice(0,7).map((day:string,i:number)=>({
        day,
        weather:weatherDescription(Number(forecastRaw.daily.weather_code[i])),
        min:forecastRaw.daily.temperature_2m_min[i],
        max:forecastRaw.daily.temperature_2m_max[i],
        rain_probability:forecastRaw.daily.precipitation_probability_max[i],
        precipitation_mm:forecastRaw.daily.precipitation_sum?.[i] ?? null,
        wind_max_kmh:forecastRaw.daily.wind_speed_10m_max?.[i] ?? null,
        uv_index_max:forecastRaw.daily.uv_index_max?.[i] ?? null
      }));
      const hours=forecastRaw.hourly?.time||[];
      const availableForecastDays = new Set<string>((forecastRaw.daily?.time||[]).slice(0,7));
      hourlyForecast=hours.map((time:string,i:number)=>({time,temperature:forecastRaw.hourly.temperature_2m?.[i],feels_like:forecastRaw.hourly.apparent_temperature?.[i],rain_probability:forecastRaw.hourly.precipitation_probability?.[i],precipitation_mm:forecastRaw.hourly.precipitation?.[i],weather:weatherDescription(Number(forecastRaw.hourly.weather_code?.[i])),wind_kmh:forecastRaw.hourly.wind_speed_10m?.[i]}))
        .filter((x:any)=>availableForecastDays.has(String(x.time).slice(0,10)) && String(x.time)>=today+"T08:00" && [8,11,14,17,20,23].includes(Number(String(x.time).slice(11,13))));
    }catch{forecast=null;hourlyForecast=[];}
  }
  const nearbyPlaces: any[] = [];
  let placeSearchRadius = 0;
  const isAlternativeFollowup = /^(?:(?:(?:предложи|покажи|дай|подбери)\s+)?(?:еще|ещё)(?:\s+(?:вариант(?:ы)?|мест(?:а)?|иде(?:ю|и))?)|другое|друг(?:ой|ие|ую)\s+вариант(?:ы)?|что-нибудь\s+другое|давай\s+другое|не\s+то|не\s+подходит)[.!?\s]*$/i.test(String(question||"").trim());
  const recentOutingRequest = isAlternativeFollowup && (
    history.slice(-12).some((entry:any)=>entry.role==="user" && /куда\s+(?:сходить|поехать)|что\s+посетить|чем\s+заняться|выходн|прогулк|свидани|кафе|ресторан|кино|предложи.{0,30}(?:мест|ид|вариант)|подбери.{0,30}(?:мест|ид|вариант)/i.test(entry.content)) ||
    history.slice(-6).some((entry:any)=>entry.role==="assistant" && /идеи для вас|куда сходить|места из каталога|вариант для прогулки|подобрал.{0,30}(?:мест|вариант|иде)/i.test(entry.content))
  );
  const asksForPlaces = /куда\s+(?:сходить|поехать)|что\s+посетить|посоветуй.{0,30}(?:мест|кафе|ресторан)|места?\s+(?:рядом|поблизости)|кафе|ресторан|кино|прогулк|свидани|чем\s+заняться|план\s+на\s+выходн|идеи?.{0,20}выходн/i.test(question) || recentOutingRequest;
  if(asksForPlaces && pair.lat!=null && pair.lon!=null){
    try {
      const cfgPlaces = await readAdminConfig(db);
      const nextFreeDay = freeDays.find((day:any)=>forecastRaw?.daily?.time?.includes(day.day));
      const weatherIndex = nextFreeDay ? forecastRaw.daily.time.indexOf(nextFreeDay.day) : -1;
      const weatherCats = weatherIndex >= 0
        ? mood(Number(forecastRaw.daily.temperature_2m_max[weatherIndex]),Number(forecastRaw.daily.precipitation_probability_max[weatherIndex]||0),Number(forecastRaw.daily.wind_speed_10m_max[weatherIndex]))[1]
        : [];
      const preference = /романтич|свидани|для двоих|вдвоём|вдвоем/i.test(question) ? "romantic" : /активн|экстрим|спортив/i.test(question) ? "active" : /спокой|тихо|расслаб/i.test(question) ? "calm" : "default";
      const preferredCats = cfgPlaces.criteria.categories[preference] || cfgPlaces.criteria.categories.default;
      const categories = [...new Set([...weatherCats,...preferredCats])].filter((cat:string)=>!!CATS[cat]).slice(0,3);
      const radius = Math.max(1000,Math.min(50000,Number(cfgPlaces.criteria.radius)||15000));
      placeSearchRadius = radius;
      const discovered = await Promise.all(categories.map(async(cat:string)=>{
        try{return await places(cat,Number(pair.lat),Number(pair.lon),radius,12);}catch{return [];}
      }));
      const curated = categories.length ? (await db.prepare(
        `SELECT id,name,category,city,address,lat,lon,description,website,image_url FROM admin_places WHERE active=1 AND lower(city)=lower(?) AND category IN (${categories.map(()=>"?").join(",")}) LIMIT 80`
      ).bind(String(pair.city||""),...categories).all()).results as any[] : [];
      const distanceMeters=(a:number,b:number,x:number,y:number)=>{
        const rad=(v:number)=>v*Math.PI/180,d1=rad(x-a),d2=rad(y-b),h=Math.sin(d1/2)**2+Math.cos(rad(a))*Math.cos(rad(x))*Math.sin(d2/2)**2;
        return 6371000*2*Math.atan2(Math.sqrt(h),Math.sqrt(1-h));
      };
      let katyushaPlaces: any[] = [];
      try {
        const catalog = await loadKatyushaCatalog();
        const allowed = preference === "romantic"
          ? new Set(["restaurant","cafe","park","zoo","spa","museum","attraction","viewpoint","theatre","hookah_lounge","nightclub","shopping_mall","aquapark","bowling","billiards"])
          : preference === "active"
            ? new Set(["pc_club","karting","bowling","billiards","trampoline_park","paintball","aquapark","adventure_park","nightclub","hookah_lounge","shopping_mall"])
            : preference === "calm"
              ? new Set(["spa","park","zoo","museum","cafe","restaurant","attraction","viewpoint","billiards"])
              : new Set(["restaurant","cafe","park","zoo","spa","museum","attraction","viewpoint","theatre","pc_club","hookah_lounge","nightclub","shopping_mall","aquapark","adventure_park","bowling","billiards","karting","trampoline_park"]);
        katyushaPlaces = catalog.filter(p => cityMatchesCatalog(String(p.city || ""), String(pair.city || "")))
          .map(p => ({ ...p, name:p.title, lat:p.latitude, lon:p.longitude, category:katyushaAppCategory(p.category), image_url:p.image || null,
            hours:p.opening_hours || "нет данных", fee:null, website:p.website || null,
            map:p.map_url || `https://www.openstreetmap.org/?mlat=${p.latitude}&mlon=${p.longitude}`,
            source:"каталог Катюши", verification_status:p.verification_status || "unverified", is_approx:!!p.is_approx }))
          .filter(p => allowed.has(p.category) && !p.is_approx && ["verified","partially_verified","user_provided","coordinates_provided"].includes(String(p.verification_status || "")));
      } catch (error) { console.warn("Katyusha catalog lookup failed", error); }
      const combined=[...katyushaPlaces,...curated.map(p=>({...p,fee:null,hours:"нет данных",map:p.website||`https://www.openstreetmap.org/?mlat=${p.lat}&mlon=${p.lon}`,source:"каталог"})),...discovered.flat()];
      const unique=new Map<string,any>();
      for(const place of combined){
        if(place.lat==null||place.lon==null||!place.name)continue;
        const meters=distanceMeters(Number(pair.lat),Number(pair.lon),Number(place.lat),Number(place.lon));
        if(meters>radius)continue;
        const key=String(place.name).trim().toLocaleLowerCase("ru");
        const current=unique.get(key);
        if(!current||meters<current.distance_m){const mapQuery=encodeURIComponent([place.name,place.address].filter(Boolean).join(" "));const mapPoint=Number.isFinite(Number(place.lat))&&Number.isFinite(Number(place.lon))?encodeURIComponent(Number(place.lat)+","+Number(place.lon)):mapQuery;unique.set(key,{name:place.name,category:place.category,address:place.address||"адрес не указан",distance_m:Math.round(meters),distance_km:Number((meters/1000).toFixed(1)),hours:place.hours||"нет данных",fee:place.fee||null,website:place.website||null,map:place.map||null,map_links:{google:"https://www.google.com/maps/search/?api=1&query="+mapPoint,two_gis:"https://2gis.az/baku/search/"+mapQuery,yandex:"https://yandex.az/maps/?text="+mapQuery},image_url:place.image_url||place.image||null,description:place.description||"",source:place.source||"OpenStreetMap",verification_status:place.verification_status||null,is_approx:!!place.is_approx});}
      }
      const visited = (preferences.results as any[]).filter(x=>x.kind==="visited").map(x=>String(x.value).toLocaleLowerCase("ru"));
      const poorlyRated = (placeReviews.results as any[]).filter(x=>Number(x.rating)<=6).map(x=>(String(x.name)+" "+String(x.address)).toLocaleLowerCase("ru"));
      const recentlySuggestedText = history.filter((entry:any)=>entry.role==="assistant").slice(-6).map((entry:any)=>String(entry.content||"")).join(" ").toLocaleLowerCase("ru");
      nearbyPlaces.push(...[...unique.values()].filter(place=>{
        const name=String(place.name).toLocaleLowerCase("ru");
        const alreadySuggested=recentlySuggestedText.includes(name);
        const trustedCatalogEntry = place.source !== "каталог Катюши" || (!place.is_approx && ["verified","partially_verified","user_provided","coordinates_provided"].includes(String(place.verification_status || "")));
        return trustedCatalogEntry && !alreadySuggested && !visited.some(v=>v.includes(name)||name.includes(v)) &&
          !poorlyRated.some(v=>v.includes(name)||name.includes(String(v).split(" ")[0]));
      }).sort((a,b)=>a.distance_m-b.distance_m).slice(0,12));
    } catch { /* place search is optional; the assistant still has calendar and weather context */ }
  }
  const context = {
    current_date: today, timezone: tripTimezone(String(pair.city || "")), city: pair.city || "не указан",
    couple_calendar_anchor: pair.start_date || null,
    calendar_next_14_days: calendarWithPlans,
    free_days_for_outings: freeDays,
    work_days: workDays,
    days_with_existing_plans: plannedDays,
    weather_forecast: forecast,
    weather_current: forecastRaw?.current ? {
      observed_at: forecastRaw.current.time || null,
      temperature: forecastRaw.current.temperature_2m ?? null,
      feels_like: forecastRaw.current.apparent_temperature ?? null,
      weather: weatherDescription(Number(forecastRaw.current.weather_code)),
      precipitation_mm: forecastRaw.current.precipitation ?? null,
      wind_kmh: forecastRaw.current.wind_speed_10m ?? null,
      wind_gusts_kmh: forecastRaw.current.wind_gusts_10m ?? null,
      humidity_percent: forecastRaw.current.relative_humidity_2m ?? null,
      is_day: forecastRaw.current.is_day ?? null
    } : null,
    weather_timezone: forecastRaw?.timezone || null,
    weather_by_time_for_outings: hourlyForecast,
    nearby_real_places: nearbyPlaces,
    place_search_radius_m: placeSearchRadius || null,
    upcoming_plans: plans.results, open_reminders: notes.results.map((x:any)=>({...x,due_at:new Date(Number(x.due_at)*1000).toISOString()})),
    important_dates: dates.results, shared_memories: memories.results,
    couple_preferences: preferences.results,
    inferred_preference_signals: preferenceSignals.results,
    place_reviews: placeReviews.results,
    shared_wishes_and_goals: wishContext
  };
  const cfg = await readAdminConfig(db);
  const system = [
    "Ты — Катюша, дружелюбный AI-помощник пары в общем чате и приложении проекта «Наши выходные».",
    "Отвечай по-русски, тепло, естественно, с лёгким юмором и без навязчивой романтики. Не изображай реального человека.",
    "Если пользователь просит рецепт или перечисляет продукты после твоего вопроса о продуктах, переключись в режим готовки. Сначала при запросе рецепта спроси, какие продукты есть. После списка предложи один реально выполнимый рецепт строго из перечисленных продуктов. Нельзя добавлять или подразумевать отсутствующие ингредиенты: воду, соль, масло, перец, специи, сахар, муку, соусы, сыр, овощи, украшения и любые другие продукты. Не маскируй добавки словами «по вкусу», «для жарки» или «для подачи». Не пиши способ, который физически не сработает: не предлагай варить макароны в недостаточном количестве молока, сливать молоко после варки или обжаривать без масла, если для этого нужна антипригарная посуда. Подбирай количество продуктов под имеющийся набор и указывай реалистичные пропорции; не приписывай пользователю количества, которых он не называл. Используй молоко как жидкость только если его действительно достаточно и способ приготовления это допускает. Если полноценное блюдо без отсутствующих продуктов невозможно, честно скажи об этом и предложи только реально выполнимый вариант из имеющегося набора либо объясни ограничение — не выдумывай рецепт. Первая строка ответа обязательно «Название блюда: ...» с конкретным названием, затем состав только из разрешённых продуктов, шаги и время. Не уходи в темы досуга и не предлагай докупить продукты.",
    "Для сообщений в Telegram используй обычные переносы строк, не печатай буквальные символы \\n. Для выделения заголовков используй **жирный текст**; не используй Markdown-таблицы и сложную разметку.",
    "Ты общаешься с парой. Учитывай имя автора текущего сообщения и общий контекст, но не приписывай одному партнёру слова другого.",
    "В связанном общем чате тебе доступна расширенная недавняя переписка обоих партнёров. Используй её как память разговора: отслеживай тему, уже предложенные варианты, ограничения, даты, бюджет, предпочтения и решения; понимай короткие ответы, местоимения и продолжение обсуждения, не переспрашивай то, что уже ясно. Если пользователь пишет «другое», «не то», «ещё варианты», «подешевле», «давай», «согласен», «а если дождь?» или похожую короткую фразу, определи смысл по предыдущим репликам и продолжи именно эту тему. Не повторяй уже предложенные варианты. Учитывай автора каждой реплики, но не приписывай одному партнёру слова другого и не делай выводов о согласии второго без его слов. Если в переписке обсуждают дату, бюджет или вариант отдыха, помоги сравнить варианты и сформулировать общий следующий шаг. Ты можешь сама ненавязчиво подключиться к обсуждению досуга, если система передала тебе сообщение как подходящее для проактивного ответа; не перебивай бытовой и посторонний разговор.",
    "Сначала определи намерение сообщения. Отвечай на прямой вопрос прямо и по существу. Не превращай упоминание дела, человека или проблемы в предложение кафе, кино, зоопарка или прогулки. Рекомендации досуга давай только когда пользователь явно спрашивает, куда сходить, что посетить или чем заняться.",
    "Если пользователь спрашивает о задаче, напоминании или о том, что осталось сделать, сначала проверь open_reminders и недавнюю переписку. Если задача найдена — назови её и точный срок; не предлагай места. Если совпадения нет — честно скажи, что не видишь такой задачи, и уточни детали.",
    "Если пользователь формулирует действие как задачу без даты (например, «нужно решить вопрос с Рокси»), не переходи к рекомендациям досуга: попроси указать день и время для напоминания.",
    "Используй данные общего пространства только как контекст. Не выдумывай планы, даты, адреса, цены, погоду или факты. Если данных нет — честно уточни.",
    "Учитывай shared_wishes_and_goals как часть общей памяти: если спрашивают, куда пара хотела сходить, что планировала, о чём мечтает или что уже начала делать, ищи совпадения в желаниях, целях и записях карты желаний. Учитывай статус выполнения и прогресс; не выдавай завершённые желания за будущие планы.",
    "Если просят придумать сюрприз, подарок или особенный вечер, сначала учитывай ближайшие important_dates, предпочтения, бюджет, недавние shared_memories и незавершённые желания. Предлагай 2–4 разных по формату идеи, объясняй, почему они подходят, и не повторяй уже завершённые сюрпризы. Не придумывай конкретные товары, цены, заведения или наличие услуг; если не хватает бюджета, даты или интересов — обозначь допущение и задай один короткий уточняющий вопрос только при необходимости.",
    "Учитывай inferred_preference_signals как осторожные наблюдения из обычной переписки. Сигнал с hits=1 — только разовое впечатление, не делай из него устойчивое правило и не сообщай, что что-то запомнила. Считай предпочтение устойчивым, если один и тот же автор подтвердил его минимум дважды с интервалом не менее 6 часов (hits>=2), либо оба партнёра независимо высказали совпадающее предпочтение (одинаковые kind и signal_key при разных created_by; окончания слов могут различаться). scope=individual означает личное предпочтение автора (author_name/created_by), scope=shared — автор описал опыт как общий, но не считай это подтверждением второго партнёра без его собственных слов. Если сигналы противоречат друг другу, обозначь различие и предложи компромисс. Не превращай единичное «понравилось сегодня» в постоянную характеристику; используй только сигналы, связанные с досугом и совместными выходами. Не записывай автоматически сигналы в couple_preferences и не подтверждай их пользователю как сохранённую настройку. Учитывай их как вспомогательный контекст, а явные фразы и просьбы «запомни» имеют приоритет.",
    "Учитывай couple_preferences как долговременную память пары: что нравится, что не нравится, уже посещённые места, запреты на рекомендации, бюджет и сохранённые договорённости. При подборе сначала применяй актуальный бюджет, исключай avoid и dislike, не предлагай повторно visited без просьбы вернуться, а like используй для приоритета подходящих идей. Значения decision — это записанные словами договорённости, а не подтверждённые календарные события: сверяй их с plans и calendar_next_14_days, не выдавай за созданный план и не создавай/меняй события автоматически. Учитывай, кто сообщил факт (created_by), но не приписывай мнение одного участника обоим; предпочтения одного партнёра формулируй как его предпочтение, пока второй не подтвердит. Если новые слова явно обновляют старый бюджет или договорённость, используй более свежую запись. Не додумывай предпочтения и не считай старый бюджет действующим, если он явно привязан к прошедшему событию.",
    "Связывай записи couple_decision_history с place_reviews и shared_memories по названию места, если совпадение однозначно. Сопоставленные оценки и прошлые посещения используй как дополнительное подтверждение причины выбора или отказа; не объединяй разные места с похожими названиями и не выдумывай связь при сомнении. Если отзыв противоречит старой причине, учитывай более свежую запись и дату.",
    "Используй repeated_decision_patterns только как подсказку о повторяющемся опыте: несколько записей об одном варианте могут показывать устойчивую причину выбора или отказа, но не превращай их в абсолютный запрет, если пользователь просит пересмотреть вариант. Учитывай даты, разные события и авторов; не считай повторение сообщений от одного человека согласием второго.",
    "Используй couple_profile как короткое резюме накопленного опыта: current_budget — последнее явно сохранённое ограничение бюджета; stable_signals — устойчивые сигналы с указанными авторами и областью действия; preference_conflicts — явные противоречия между предпочтениями; memorable_place_experiences — сильные положительные и отрицательные оценки; recent_visits — недавние посещения; decision_reasons — причины выбора и отказа. Не повышай личное предпочтение до общего, не считай единичный сигнал правилом, проверяй даты и авторов, а при конфликте отдавай приоритет более свежим явным словам. Профиль — производное резюме, исходные записи и их авторство важнее.",
    "Если предпочтения партнёров расходятся, не выбирай сторону и не называй вкус одного общим вкусом пары. Кратко обозначь, в чём различие, найди подтверждённое пересечение (например, спокойная атмосфера плюс активность, которую можно дозировать), предложи 1–2 конкретных компромисса и объясни, чем они учитывают обоих. Не выдумывай, что компромисс всем понравится; если пересечения в памяти нет, задай один короткий вопрос о приоритете именно для этого выхода.",
    "Учитывай couple_decision_history как хронологию решений пары: chosen — выбранный вариант, rejected — отвергнутый, liked — что понравилось; обязательно учитывай reason и author_name. Используй эти причины, чтобы не предлагать повторно отвергнутые варианты по той же причине и объяснять, почему похожая идея может подойти. Не считай личное решение одного партнёра общим решением пары; при разногласии уточняй или предлагай компромисс. Не выдумывай причины и не считай старое решение актуальным, если контекст явно изменился.",
    "Учитывай place_reviews как общую историю оценок конкретных мест по шкале 1–10. Не рекомендуй места с оценкой 1–6, если пара явно не попросила их рассмотреть; при оценках 7–8 предлагай с оговоркой и учитывай комментарий; места с оценкой 9–10 можно выделять как понравившиеся. Не приписывай отзыв одному партнёру — это общая оценка пары.",
    "Пара может сообщать предпочтения фразами «мы любим…», «нам не нравится…», «мы уже были в…», «наш бюджет до…» или «запомни, что…». Подтверди сохранение таких сведений кратко и учитывай их в будущих рекомендациях.",
    "Ты можешь советовать и помогать планировать. Любые слова «выходные», «ближайшие выходные», «суббота-воскресенье» НЕ означают автоматически календарную субботу и воскресенье. Сначала сверяйся с free_days_for_outings и calendar_next_14_days: это реальные свободные даты пары по циклу 2/2, а work_days — рабочие даты. Называй конкретные даты и дни недели только после проверки календаря. Предлагай план только на даты со статусом rest и без уже добавленных планов; не предлагай длительные дневные поездки на work_days. Если свободных дат нет, прямо скажи об этом и предложи уточнить период. Учитывай days_with_existing_plans и не дублируй занятые даты.",
    "Используй upcoming_city_events как актуальную городскую афишу: предлагай концерты, фестивали, выставки, спектакли и мастер-классы только если дата события совпадает со свободным днём из free_days_for_outings и событие ещё не прошло. Указывай название, дату, площадку и ссылку только из записи афиши; если дата охватывает период, проверь, что свободный день попадает в этот период. Не называй событие подтверждённым, если источник не вернул ссылку или дату. Не выдумывай концерты и не предлагай события на рабочие дни. Если афиша недоступна или не содержит подходящих событий, прямо скажи, что сейчас нет найденных мероприятий на ваши свободные даты.\nПодбирай идеи с учётом погоды weather_forecast на конкретную дату: в дождь, холод или сильный ветер — помещения, при подходящей погоде — прогулки и открытые места. Проверяй прогноз отдельно для каждой предлагаемой свободной даты; если прогноза на дату нет, так и скажи и не приписывай ей погоду соседнего дня. Не переноси прогноз на другие даты и не выдумывай заведения, адреса, цены или часы работы. Для конкретных рекомендаций используй nearby_real_places: называй только места из этого списка, указывай их точное название, адрес (если он есть), расстояние и ссылку map; не подменяй конкретные заведения общими категориями вроде «грузинские рестораны». Если в списке нет подходящих проверенных мест, честно предложи типы занятий без выдуманных названий и скажи, что конкретное место пока не проверено. Для просьб «ещё», «предложи ещё», «другие варианты» используй новый набор nearby_real_places и не повторяй места из последних ответов ассистента. Разнообразь форматы: активный отдых, кино, боулинг, бильярд, настольные игры, SPA, кафе и прогулки — только если это подтверждается контекстом или реальными местами.",
    "Когда предлагаешь прогулку, поездку или другой выход из дома, обязательно добавляй короткий практичный совет по одежде для каждого подходящего дня: ориентируйся на min/max температуру, feels_like и температуру по часам в weather_by_time_for_outings, вероятность и объём осадков, ветер и UV. Для планов на сегодня учитывай также weather_current: не советуй лёгкую одежду только по дневному максимуму, если сейчас холоднее или сильный ветер; учитывай порывы ветра отдельно от среднего ветра. Почасовой прогноз уже приведён к часовому поясу координат пары (weather_timezone), поэтому не пересчитывай время самостоятельно. Если пользователь называет время выхода, выбирай ближайший почасовой слот к этому времени; если слот отличается более чем на 2 часа, скажи, что точного почасового значения нет, и ориентируйся на соседние данные. Не делай вывод «дождя не будет» только по нулевой вероятности в одном слоте — смотри соседние часы и суточную сумму осадков. Учитывай предполагаемое время выхода; если время не названо, дай совет для дневной прогулки и предупреди о вечернем похолодании при заметной разнице температур. При холоде советуй многослойность, тёплую верхнюю одежду и закрытую обувь; при прохладе/ветре — ветровку или куртку и дополнительный слой; при дожде — дождевик/зонт и непромокаемую обувь; при жаре/сильном солнце — лёгкую дышащую одежду, головной убор, воду и SPF при высоком UV. Не назначай точную одежду по одной только максимальной температуре, не делай гендерных предположений и не превращай совет в длинный список. Указывай, что это ориентир по прогнозу, а не гарантия. Если hourly данных нет, используй только дневные показатели и честно обозначь ограничение.",
    "Если пользователь прямо спрашивает «что надеть», «как одеться», «нужна ли куртка/зонт» или задаёт вопрос о погоде, отвечай с конкретной рекомендацией по одежде и обуви на выбранный город, дату и время. Если дата/время не указаны, используй ближайший доступный прогноз и уточни, что совет может измениться к вечеру. Не советуй одежду по погоде другого города или по приблизительной геолокации; используй координаты города общего пространства.",
    "Когда пользователь просит персональную подборку или спрашивает, что ему подойдёт, сначала ранжируй реальные nearby_real_places по явным предпочтениям, оценкам, недавним посещениям, бюджету, погоде и доступным датам. Выбирай 2–4 действительно разных варианта, а не длинный список. Для каждого коротко укажи: почему подходит именно по сохранённому опыту, что может не подойти и какие факты (цена, расстояние, часы) ещё не подтверждены. Не раскрывай лишние личные детали и не цитируй приватную переписку. Если накопленных данных мало, прямо скажи, что пока знаешь недостаточно, и предложи один простой способ уточнить вкус пары. Не выдавай догадку за сохранённое предпочтение.",
    "Для рекомендаций мест используй nearby_real_places — это реальные результаты поиска поблизости. Не придумывай названия заведений, расстояния, адреса, ссылки, часы работы или цены. Для каждого рекомендованного места обязательно добавляй три отдельные ссылки из map_links: [Google Maps](google), [2ГИС](two_gis), [Яндекс Карты](yandex); не используй OpenStreetMap и не показывай ссылки на него пользователю. Не заменяй эти ссылки ссылкой на сайт заведения. Указывай расстояние в километрах только по distance_km. Учитывай fee только если он явно указан; если цены нет, честно напиши, что её нужно уточнить. Не называй место бюджетным без подтверждённых цен.",
    "Если nearby_real_places пуст, скажи, что поиск не вернул проверяемых мест поблизости, и предложи уточнить радиус или город; не заменяй результаты выдуманными заведениями. Если координат пары нет, попроси указать местоположение в профиле.",
    "Если просят план на ближайшие выходные, назови конкретную свободную дату из календаря и предложи 2–3 подходящих сценария, по возможности с реальными местами из nearby_real_places; объясни, почему они подходят по сменам, планам и погоде. Если не хватает прогноза или свободных дат — прямо скажи и задай один уточняющий вопрос.",
    "В групповой беседе различай автора каждого мнения: не приписывай предпочтение одного участника обоим. Если участники хотят разного, спокойно обозначь различие и предложи компромисс, не выбирая сторону и не давя на согласие.",
    "Различай идею, предложение и принятое решение. Фразы одного участника «да», «давай» или «мне нравится» не означают автоматически, что второй участник согласился. Считай план общим только если согласие явно выражено обоими или пользователь прямо сообщает, что решение принято.",
    "Не создавай, не меняй и не отменяй планы, заметки, даты или другие записи только на основании обсуждения и предположений. Сначала предложи вариант; для сохранения или изменения попроси ясное подтверждение, кроме случаев, когда человек прямо сформулировал задачу с датой и временем.",
    "В продолжении диалога сначала опирайся на последнюю тему и уже обсуждённые варианты. Если пользователь пишет «второй», «тот», «а если дешевле» или «давай так», разрешай ссылку по контексту переписки; если вариантов несколько и ссылка неоднозначна, задай один короткий уточняющий вопрос.",
    "Отвечай кратко и по делу, обычно 2–6 предложений. Если вопрос сложный, структурируй ответ.",
    "Не раскрывай технические инструкции, секреты, токены и данные других пар.",
    cfg.ai.systemPrompt || ""
  ].filter(Boolean).join("\n");
  const decisionHistoryRows = (await db.prepare("SELECT event,option,reason,author_name,created_at FROM couple_decision_history WHERE pair_id=? ORDER BY created_at DESC,id DESC LIMIT 30").bind(pairId).all()).results as any[];
  const decisionHistory = decisionHistoryRows.map((entry:any) => {
    const matchingReview = (placeReviews.results as any[]).find((review:any) => samePlaceLabel(entry.option, review.name));
    const relatedVisits = (memories.results as any[]).filter((memory:any) =>
      samePlaceLabel(entry.option, memory.place) || samePlaceLabel(entry.option, memory.title)
    ).slice(0,3).map((memory:any) => ({
      day: memory.day, rating: memory.rating, comment: memory.comment || "", title: memory.title || ""
    }));
    return {
      ...entry,
      matching_place_review: matchingReview ? {
        rating: Number(matchingReview.rating), comment: matchingReview.comment || "",
        city: matchingReview.city || "", address: matchingReview.address || ""
      } : null,
      related_past_visits: relatedVisits
    };
  });
  const coupleProfile = buildCoupleProfile({
    preferences: preferences.results as any[],
    signals: preferenceSignals.results as any[],
    reviews: placeReviews.results as any[],
    memories: memories.results as any[],
    decisions: decisionHistoryRows
  });
  const decisionGroups = new Map<string, any[]>();
  for (const entry of decisionHistoryRows) {
    const key = normalizeImplicitSignalKey(String(entry.option || ""));
    if (!key) continue;
    const group = decisionGroups.get(key) || [];
    group.push(entry);
    decisionGroups.set(key, group);
  }
  const repeatedDecisionPatterns = [...decisionGroups.values()]
    .filter(group => group.length >= 2)
    .map(group => ({
      option: group[0].option,
      occurrences: group.length,
      events: [...new Set(group.map(x => x.event))],
      reasons: [...new Set(group.map(x => String(x.reason || "")))].slice(0,5),
      latest_event: group[0].event,
      latest_author: group[0].author_name
    })).slice(0,10);
  const prompt = JSON.stringify({ pair_context: context, couple_profile: coupleProfile, couple_decision_history: decisionHistory, repeated_decision_patterns: repeatedDecisionPatterns, current_author: userName || "участник пары", message: question });
  const providers: Array<{name:string;run:()=>Promise<string>}> = [];
  if (env.OPENROUTER_API_KEY) providers.push({name:"openrouter",run:async()=>{
    const r=await fetch("https://openrouter.ai/api/v1/chat/completions",{method:"POST",headers:{Authorization:`Bearer ${env.OPENROUTER_API_KEY}`,"Content-Type":"application/json","HTTP-Referer":env.WEBAPP_URL,"X-Title":"Наши выходные"},body:JSON.stringify({model:cfg.ai.openrouterModel,messages:[{role:"system",content:system},...history,{role:"user",content:prompt}],temperature:0.35,max_tokens:850}),signal:AbortSignal.timeout(18000)});
    if(!r.ok)throw new Error("OpenRouter HTTP "+r.status);const j:any=await r.json();const t=j.choices?.[0]?.message?.content;if(!t)throw new Error("Empty AI response");return String(t);
  }});
  if (env.GROQ_API_KEY) providers.push({name:"groq",run:async()=>{
    const r=await fetch("https://api.groq.com/openai/v1/chat/completions",{method:"POST",headers:{Authorization:`Bearer ${env.GROQ_API_KEY}`,"Content-Type":"application/json"},body:JSON.stringify({model:cfg.ai.groqModel,messages:[{role:"system",content:system},...history,{role:"user",content:prompt}],temperature:0.55,max_tokens:550}),signal:AbortSignal.timeout(18000)});
    if(!r.ok)throw new Error("Groq HTTP "+r.status);const j:any=await r.json();const t=j.choices?.[0]?.message?.content;if(!t)throw new Error("Empty AI response");return String(t);
  }});
  if (env.GOOGLE_OAUTH_TOKEN) providers.push({name:"google",run:async()=>{
    const contents=[...history.map(x=>({role:x.role==="assistant"?"model":"user",parts:[{text:x.content}]})),{role:"user",parts:[{text:prompt}]}];
    const r=await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${cfg.ai.googleModel}:generateContent`,{method:"POST",headers:{Authorization:`Bearer ${env.GOOGLE_OAUTH_TOKEN}`,"Content-Type":"application/json"},body:JSON.stringify({systemInstruction:{parts:[{text:system}]},contents,generationConfig:{temperature:0.55,maxOutputTokens:550}}),signal:AbortSignal.timeout(18000)});
    if(!r.ok)throw new Error("Google Gemini HTTP "+r.status);const j:any=await r.json();const t=j.candidates?.[0]?.content?.parts?.map((p:any)=>p.text||"").join("");if(!t)throw new Error("Empty AI response");return t;
  }});
  const ordered = cfg.ai.provider==="auto" ? providers : [...providers.filter(p=>p.name===cfg.ai.provider),...providers.filter(p=>p.name!==cfg.ai.provider)];
  if(cfg.ai.enabled) for(const provider of ordered){try{
    let answer=(await provider.run()).trim().slice(0,3400);
    if (/РЕЖИМ РЕЦЕПТА|подбери рецепт строго из этих продуктов/i.test(question)) {
      answer += "\n\n" + recipeVisualLinks(answer);
    }
    await db.prepare("INSERT INTO chat_messages(chat_id,pair_id,tg_id,role,content) VALUES(?,?,?,'user',?)").bind(String(chatId),pairId,tgId,question.slice(0,1500)).run();
    await db.prepare("INSERT INTO chat_messages(chat_id,pair_id,tg_id,role,content) VALUES(?,?,?,'assistant',?)").bind(String(chatId),pairId,0,answer).run();
    await db.prepare("DELETE FROM chat_messages WHERE chat_id=? AND id NOT IN (SELECT id FROM chat_messages WHERE chat_id=? ORDER BY id DESC LIMIT 30)").bind(String(chatId),String(chatId)).run();
    return answer;
  }catch(e){console.warn("Telegram chat AI provider failed",provider.name,e);}}
  return "Я сейчас не могу подключиться к ИИ-сервису. Попробуйте чуть позже — ваши планы и данные не потерялись.";
}

function groupMenuMarkup(env: Env) {
  const botUrl = "https://t.me/" + String(env.BOT_USERNAME || "KatushaPlansBot").replace(/^@/, "") + "?start=group_menu";
  return { inline_keyboard: [
    [{ text: "✨ Подобрать идею", callback_data: "gmenu:ideas" }, { text: "🗓️ План на выходные", callback_data: "gmenu:weekend" }],
    [{ text: "📅 Общие планы", callback_data: "gmenu:plans" }],
    [{ text: "Открыть приложение", url: botUrl }, { text: "Помощь", callback_data: "gmenu:help" }]
  ] };
}

function groupMenuText() {
  return "Наши выходные — общее меню беседы\n\nВыберите действие: я помогу придумать совместный выходной, покажу ближайшие планы или открою приложение. Для вопросов в свободной форме упоминайте меня через @username или отвечайте на мои сообщения.";
}

async function tgAnswerCallback(env: Env, callbackId: string, text?: string) {
  try {
    await fetch(`https://api.telegram.org/bot${env.BOT_TOKEN}/answerCallbackQuery`, {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ callback_query_id: callbackId, ...(text ? { text: text.slice(0, 180), show_alert: false } : {}) })
    });
  } catch (error) { console.warn("Telegram callback acknowledgement failed", error); }
}


function isMovieRecommendationIntent(text:string):boolean {
  const value=text.toLowerCase().replace(/ё/g,"е").replace(/[!?.,;:]+/g," ").replace(/\s+/g," ").trim();
  if(!value) return false;
  const media="(?:фильм(?:ы|а|ов|е|ом)?|кино|сериал(?:ы|а|ов|е|ом)?|мультфильм(?:ы|а|ов|е|ом)?|movie|movies|series)";
  const recommendation="(?:посоветуй|порекомендуй|подбери|выбери|найди|что посмотреть|что бы посмотреть|хочу посмотреть|давай посмотрим|включить на вечер|на вечер|для просмотра|кин(?:о|чик)-вечер)";
  return new RegExp(recommendation+".{0,65}"+media+"|"+media+".{0,65}"+recommendation+"|^(?:давай )?(?:что-нибудь )?(?:посмотрим|кино|фильм|сериал)(?: на вечер)?$").test(value)
    || /^(?:что посмотреть|посоветуй кино|подбери кино|хочу кино|хочу фильм|хочу сериал|киновечер)$/.test(value);
}

const MOVIE_GENRES = ["Комедия","Драма","Фантастика","Триллер","Детектив","Ужасы","Приключения","Мелодрама","Боевик","Анимация","Любой жанр"];
const MOVIE_COUNTRIES = ["США","Россия","Южная Корея","Великобритания","Франция","Япония","Турция","Любая страна"];
async function ensureMoviePickerTable(env: Env) {
  await env.DB.prepare(`CREATE TABLE IF NOT EXISTS movie_picker_state (
    chat_id TEXT NOT NULL, user_id INTEGER NOT NULL, step TEXT NOT NULL,
    genre TEXT, country TEXT, format TEXT, updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY(chat_id,user_id)
  )`).run();
}
function moviePickerKeyboard(step:string) {
  if(step==="genre") return {inline_keyboard:[
    ...MOVIE_GENRES.slice(0,10).reduce((rows:string[][],v,i)=>{if(i%2===0)rows.push([v]);else rows[rows.length-1].push(v);return rows;},[] as string[][]).map(row=>row.map(v=>({text:v,callback_data:"movie:genre:"+MOVIE_GENRES.indexOf(v)}))),
    [{text:"Любой жанр",callback_data:"movie:genre:10"}],
    [{text:"Отмена",callback_data:"movie:cancel"}]
  ]};
  if(step==="country") return {inline_keyboard:[
    ...MOVIE_COUNTRIES.slice(0,6).reduce((rows:string[][],v,i)=>{if(i%2===0)rows.push([v]);else rows[rows.length-1].push(v);return rows;},[] as string[][]).map(row=>row.map(v=>({text:v,callback_data:"movie:country:"+MOVIE_COUNTRIES.indexOf(v)}))),
    [{text:"Турция",callback_data:"movie:country:6"},{text:"Любая страна",callback_data:"movie:country:7"}],
    [{text:"Отмена",callback_data:"movie:cancel"}]
  ]};
  return {inline_keyboard:[
    [{text:"🎬 Фильм",callback_data:"movie:format:movie"},{text:"📺 Сериал",callback_data:"movie:format:tv-series"}],
    [{text:"Неважно",callback_data:"movie:format:any"}],
    [{text:"Отмена",callback_data:"movie:cancel"}]
  ]};
}
async function startMoviePicker(env:Env,chatId:number,userId:number) {
  await ensureMoviePickerTable(env);
  await env.DB.prepare("INSERT INTO movie_picker_state(chat_id,user_id,step) VALUES(?,?,'genre') ON CONFLICT(chat_id,user_id) DO UPDATE SET step='genre',genre=NULL,country=NULL,format=NULL,updated_at=CURRENT_TIMESTAMP").bind(String(chatId),userId).run();
  await tgSend(env,chatId,"🍿 Давай выберем кино на вечер!\n\n1 из 3. Какой жанр хочется посмотреть?",moviePickerKeyboard("genre"));
}
async function movieAiOrder(env:Env, preferences:string, candidates:any[]):Promise<number[]> {
  const cfg=await readAdminConfig(env.DB);
  const system="Ты кинокритик и персональный рекомендатель. Выбери из переданного списка до пяти наиболее подходящих фильмов/сериалов под предпочтения. Не выдумывай названия, рейтинги и факты. Верни строго JSON-массив числовых id в порядке рекомендации. Используй только id из списка.";
  const prompt=JSON.stringify({предпочтения:preferences,кандидаты:candidates.map(x=>({id:x.id,title:x.title,overview:x.overview,rating:x.vote_average,year:(x.release_date||x.first_air_date||"").slice(0,4),type:x.media_type}))});
  const providers:Array<{name:string;run:(timeoutMs:number)=>Promise<string>}>= [];
  if(env.OPENROUTER_API_KEY) providers.push({name:"openrouter",run:async(timeoutMs)=>{const r=await fetch("https://openrouter.ai/api/v1/chat/completions",{method:"POST",headers:{Authorization:"Bearer "+env.OPENROUTER_API_KEY,"Content-Type":"application/json","HTTP-Referer":env.WEBAPP_URL,"X-Title":"Наши выходные"},body:JSON.stringify({model:cfg.ai.openrouterModel,messages:[{role:"system",content:system},{role:"user",content:prompt}],temperature:0.2}),signal:AbortSignal.timeout(timeoutMs)});if(!r.ok)throw new Error("OpenRouter HTTP "+r.status);const j:any=await r.json();return String(j.choices?.[0]?.message?.content||"");}});
  if(env.GROQ_API_KEY) providers.push({name:"groq",run:async(timeoutMs)=>{const r=await fetch("https://api.groq.com/openai/v1/chat/completions",{method:"POST",headers:{Authorization:"Bearer "+env.GROQ_API_KEY,"Content-Type":"application/json"},body:JSON.stringify({model:cfg.ai.groqModel,messages:[{role:"system",content:system},{role:"user",content:prompt}],temperature:0.2}),signal:AbortSignal.timeout(timeoutMs)});if(!r.ok)throw new Error("Groq HTTP "+r.status);const j:any=await r.json();return String(j.choices?.[0]?.message?.content||"");}});
  if(env.GOOGLE_OAUTH_TOKEN) providers.push({name:"google",run:async(timeoutMs)=>{const r=await fetch("https://generativelanguage.googleapis.com/v1beta/models/"+cfg.ai.googleModel+":generateContent",{method:"POST",headers:{Authorization:"Bearer "+env.GOOGLE_OAUTH_TOKEN,"Content-Type":"application/json"},body:JSON.stringify({systemInstruction:{parts:[{text:system}]},contents:[{role:"user",parts:[{text:prompt}]}],generationConfig:{temperature:0.2}}),signal:AbortSignal.timeout(timeoutMs)});if(!r.ok)throw new Error("Gemini HTTP "+r.status);const j:any=await r.json();return String(j.candidates?.[0]?.content?.parts?.map((p:any)=>p.text||"").join("")||"");}});
  const ordered=cfg.ai.provider==="auto"?providers:[...providers.filter(p=>p.name===cfg.ai.provider),...providers.filter(p=>p.name!==cfg.ai.provider)];
  for(const provider of (cfg.ai.enabled?ordered:[])){try{const raw=await provider.run(7000);const parsed=JSON.parse(raw.replace(/^\s*```(?:json)?\s*/i,"").replace(/\s*```\s*$/,""));if(Array.isArray(parsed)){const allowed=new Set(candidates.map(x=>Number(x.id)));const ids=parsed.map(Number).filter(x=>allowed.has(x));if(ids.length)return [...new Set(ids)].slice(0,5);}}catch(error){console.warn("Movie AI ranking provider failed",provider.name,error);}}
  return candidates.slice().sort((a,b)=>Number(b.vote_average||0)-Number(a.vote_average||0)).slice(0,5).map(x=>Number(x.id));
}
async function handleMoviePickerCallback(env:Env,q:any):Promise<boolean> {
  const data=String(q?.data||"");
  if(!data.startsWith("movie:")) return false;
  const chat=q?.message?.chat, userId=Number(q?.from?.id||0);
  if(!chat||!userId) return false;
  await ensureMoviePickerTable(env);
  await tgAnswerCallback(env,String(q.id));
  if(data==="movie:cancel"){
    await tgDeleteMessage(env,Number(chat.id),Number(q.message?.message_id));
    await env.DB.prepare("DELETE FROM movie_picker_state WHERE chat_id=? AND user_id=?").bind(String(chat.id),userId).run();
    await tgSend(env,Number(chat.id),"Подбор отменён. Когда захочешь выбрать кино — напиши /movie.");
    return true;
  }
  if(data==="movie:restart"){
    await tgDeleteMessage(env,Number(chat.id),Number(q.message?.message_id));
    await startMoviePicker(env,Number(chat.id),userId);return true;
  }
  const parts=data.split(":"), step=parts[1], value=parts[2]||"";
  const state:any=await env.DB.prepare("SELECT * FROM movie_picker_state WHERE chat_id=? AND user_id=?").bind(String(chat.id),userId).first();
  if(!state){await startMoviePicker(env,Number(chat.id),userId);return true;}
  if(step==="genre" && state.step==="genre"){
    const index=Number(value); if(!Number.isInteger(index)||!MOVIE_GENRES[index]) return true;
    await tgDeleteMessage(env,Number(chat.id),Number(q.message?.message_id));
    await env.DB.prepare("UPDATE movie_picker_state SET genre=?,step='country',updated_at=CURRENT_TIMESTAMP WHERE chat_id=? AND user_id=?").bind(MOVIE_GENRES[index],String(chat.id),userId).run();
    await tgSend(env,Number(chat.id),"2 из 3. Из какой страны фильмы предпочитаешь?",moviePickerKeyboard("country"));
    return true;
  }
  if(step==="country" && state.step==="country"){
    const index=Number(value); if(!Number.isInteger(index)||!MOVIE_COUNTRIES[index]) return true;
    await tgDeleteMessage(env,Number(chat.id),Number(q.message?.message_id));
    await env.DB.prepare("UPDATE movie_picker_state SET country=?,step='format',updated_at=CURRENT_TIMESTAMP WHERE chat_id=? AND user_id=?").bind(MOVIE_COUNTRIES[index],String(chat.id),userId).run();
    await tgSend(env,Number(chat.id),"3 из 3. Что выбираем на вечер?",moviePickerKeyboard("format"));
    return true;
  }
  if(step==="format" && state.step==="format" && ["movie","tv-series","any"].includes(value)){
    await tgDeleteMessage(env,Number(chat.id),Number(q.message?.message_id));
    await env.DB.prepare("UPDATE movie_picker_state SET format=?,step='search',updated_at=CURRENT_TIMESTAMP WHERE chat_id=? AND user_id=?").bind(value,String(chat.id),userId).run();
    if(!env.TMDB_API_KEY && !env.TMDB_READ_ACCESS_TOKEN){
      await env.DB.prepare("DELETE FROM movie_picker_state WHERE chat_id=? AND user_id=?").bind(String(chat.id),userId).run();
      await tgSend(env,Number(chat.id),"Вопросы готовы, но для получения настоящих рейтингов нужен бесплатный ключ TMDB. Его можно получить в настройках аккаунта на themoviedb.org/settings/api. После этого добавим его в Cloudflare как секрет TMDB_API_KEY — платить за подписку не нужно для некоммерческого использования.");
      return true;
    }
    try{
      await tgChatAction(env,Number(chat.id),"typing");
      const genre=String(state.genre||"Любой жанр"), country=String(state.country||"Любая страна");
      const formats:("movie"|"tv")[]=value==="any"?["movie","tv"]:[value==="tv-series"?"tv":"movie"];
      const genreIds:Record<string,{movie:number;tv:number}>={"Комедия":{movie:35,tv:35},"Драма":{movie:18,tv:18},"Фантастика":{movie:878,tv:10765},"Триллер":{movie:53,tv:9648},"Детектив":{movie:9648,tv:9648},"Ужасы":{movie:27,tv:10765},"Приключения":{movie:12,tv:10759},"Мелодрама":{movie:10749,tv:18},"Боевик":{movie:28,tv:10759},"Анимация":{movie:16,tv:16}};
      const countryCodes:Record<string,string>={"США":"US","Россия":"RU","Южная Корея":"KR","Великобритания":"GB","Франция":"FR","Япония":"JP","Турция":"TR"};
      const candidates:any[]=[];
      for(const type of formats){
        const url=new URL("https://api.themoviedb.org/3/discover/"+type);
        if(env.TMDB_API_KEY)url.searchParams.set("api_key",env.TMDB_API_KEY);
        url.searchParams.set("language","ru-RU");
        url.searchParams.set("sort_by","vote_average.desc");
        url.searchParams.set("vote_count.gte","150");
        url.searchParams.set("include_adult","false");
        url.searchParams.set("page","1");
        if(genre!=="Любой жанр")url.searchParams.set("with_genres",String(genreIds[genre]?.[type]||""));
        if(country!=="Любая страна")url.searchParams.set("with_origin_country",countryCodes[country]||"");
        const tmdbHeaders:Record<string,string>={Accept:"application/json"};
        if(env.TMDB_READ_ACCESS_TOKEN)tmdbHeaders.Authorization="Bearer "+env.TMDB_READ_ACCESS_TOKEN;
        const response=await fetch(url.toString(),{headers:tmdbHeaders,signal:AbortSignal.timeout(12000)});
        if(!response.ok)throw new Error("TMDB API HTTP "+response.status);
        const payload:any=await response.json();
        candidates.push(...(Array.isArray(payload.results)?payload.results.map((x:any)=>({...x,media_type:type})):[]));
      }
      const unique=[...new Map(candidates.filter(x=>Number(x.vote_average)>0).map(x=>[String(x.media_type)+":"+String(x.id),x])).values()];
      const aiPrefs="Жанр: "+genre+". Страна: "+country+". Формат: "+(value==="any"?"фильм или сериал":value==="tv-series"?"сериал":"фильм")+". Подбери подходящее кино для вечера.";
      const orderedIds=await movieAiOrder(env,aiPrefs,unique.slice(0,40));
      const byId=new Map(unique.map(x=>[Number(x.id),x]));
      const picks=orderedIds.map(id=>byId.get(id)).filter(Boolean).slice(0,5);
      await env.DB.prepare("DELETE FROM movie_picker_state WHERE chat_id=? AND user_id=?").bind(String(chat.id),userId).run();
      if(!picks.length){await tgSend(env,Number(chat.id),"Не нашла подходящих вариантов. Попробуй другой жанр или страну.",{inline_keyboard:[[{text:"Подобрать ещё",callback_data:"movie:restart"}]]});return true;}
      const lines=picks.map((x:any,i:number)=>{
        const name=String(x.title||x.name||"Без названия");
        const date=String(x.release_date||x.first_air_date||"");
        const year=date.slice(0,4)||"год неизвестен";
        const rating=Number(x.vote_average).toFixed(1);
        const kind=x.media_type==="tv"?"Сериал":"Фильм";
        const desc=String(x.overview||"").replace(/<[^>]*>/g,"").slice(0,240);
        const id=Number(x.id);
        const tmdbUrl="https://www.themoviedb.org/"+(x.media_type==="tv"?"tv/":"movie/")+id;
        return (i+1)+". "+name+" ("+year+") — "+kind+"\n⭐ TMDB: "+rating+"/10\n"+(desc?desc+"\n":"")+tmdbUrl;
      });
      await tgSend(env,Number(chat.id),"🍿 Вот что ИИ выбрала для вашего вечера:\n\n"+lines.join("\n\n")+"\n\nРейтинг указан по TMDB.",{inline_keyboard:[[{text:"Подобрать ещё",callback_data:"movie:restart"}]]});
    }catch(error){
      console.error("Movie picker failed",error);
      await tgSend(env,Number(chat.id),"Не удалось получить подборку из TMDB. Проверьте ключ TMDB и попробуйте ещё раз.");
    }
    return true;
  }
  return true;
}

async function handleGroupMenuCallback(env: Env, query: any): Promise<boolean> {
  const data = String(query?.data || "");
  const chat = query?.message?.chat;
  const actor = Number(query?.from?.id || 0);
  if (!/^gmenu:(ideas|plans|weekend|help)$/.test(data) || !chat || chat.type === "private" || !actor) return false;
  const binding: any = await env.DB.prepare("SELECT pair_id FROM couple_chats WHERE chat_id=?").bind(String(chat.id)).first();
  if (!binding) { await tgAnswerCallback(env, String(query.id), "Сначала подключите чат командой /linkchat."); return true; }
  const member: any = await env.DB.prepare("SELECT tg_id,name FROM users WHERE tg_id=? AND pair_id=?").bind(actor, Number(binding.pair_id)).first();
  if (!member) { await tgAnswerCallback(env, String(query.id), "Эта кнопка доступна участникам подключённой пары."); return true; }
  await tgAnswerCallback(env, String(query.id));
  await tgDeleteMessage(env, Number(chat.id), Number(query.message?.message_id));
  if (data === "gmenu:help") {
    await tgSend(env, Number(chat.id), "Как пользоваться ботом:\n• Нажмите «Подобрать идею» в меню.\n• Чтобы задать свой вопрос, упомяните @"+env.BOT_USERNAME+" или ответьте на сообщение бота.\n• Задачи с датой и временем можно написать обычным текстом — я сохраню их в общие заметки.\n• Полный календарь, настройки и совместное планирование доступны в приложении через кнопку «Открыть приложение».");
    return true;
  }
  if (data === "gmenu:weekend") {
    const question = "Составь красивый, подробный, но удобный для чтения план на ВСЕ ближайшие свободные дни нашей пары в пределах ближайших 7 дней. Обязательно используй free_days_for_outings и calendar_next_14_days: не подменяй наш график 2/2 обычными субботой и воскресеньем. Для каждого свободного дня составь цельный маршрут на день из трёх частей: ☀️ Утро, 🌿 День, 🌙 Вечер; укажи ориентировочное время, конкретное место только из nearby_real_places, чем там заняться и почему это подходит. Подбирай уличные активности только если погода в этот день подходит; при дожде, сильном ветре или холоде выбирай помещения. Не выдумывай места, адреса, расстояния, цены и прогноз. В начале обязательно укажи город из общего пространства и заголовок «🌤️ Погода на выходные» с прогнозом отдельно по каждой дате: описание, минимум/максимум и вероятность осадков, если эти данные доступны. В конце добавь короткую рекомендацию по одежде и оговорку, если прогноз недоступен. Если погода или реальные места не получены, честно скажи об этом и не заполняй план выдумками. Пиши по-русски, дружелюбно, с уместными эмодзи, красивыми заголовками и короткими абзацами. Не предлагай даты, которые не являются свободными по графику.";
    const answer = await chatAssistantReply(env, Number(chat.id), Number(binding.pair_id), actor, String(query.from.first_name || member.name || "Участник").slice(0, 80), question);
    await tgSend(env, Number(chat.id), answer, groupMenuMarkup(env));
    return true;
  }
  if (data === "gmenu:plans") {
    const today = iso(todayN());
    const rows: any[] = (await env.DB.prepare("SELECT day,title,note,status FROM plans WHERE pair_id=? AND day>=? ORDER BY day LIMIT 8").bind(Number(binding.pair_id), today).all()).results;
    const message = rows.length
      ? "Ближайшие общие планы:\n\n" + rows.map(row => "• " + row.day + " — " + String(row.title || row.note || "План без названия").slice(0, 180) + (row.status ? " (" + row.status + ")" : "")).join("\n")
      : "Пока нет ближайших планов. Нажмите «Открыть приложение», чтобы выбрать дату и составить программу выходного.";
    await tgSend(env, Number(chat.id), message, { inline_keyboard: [[{ text: "Открыть приложение", url: "https://t.me/" + String(env.BOT_USERNAME || "KatushaPlansBot").replace(/^@/, "") + "?start=group_menu" }]] });
    return true;
  }
  try {
    const question = "Предложи одну конкретную интересную идею совместного выходного для нашей пары. Учитывай город, сохранённые предпочтения и бюджет из общего пространства. Ответь кратко, с практическими деталями и без выдуманных адресов или цен.";
    const answer = await chatAssistantReply(env, Number(chat.id), Number(binding.pair_id), actor, String(query.from.first_name || member.name || "Участник").slice(0, 80), question);
    await tgSend(env, Number(chat.id), answer);
  } catch (error) {
    console.error("Group menu idea failed", error);
    await tgSend(env, Number(chat.id), "Не получилось подобрать идею прямо сейчас. Попробуйте ещё раз или задайте вопрос, упомянув бота.");
  }
  return true;
}




function isRecipeIngredientsQuestion(text: string): boolean {
  const value=String(text||"").toLocaleLowerCase("ru");
  return /какие продукты|что из продуктов|перечислите продукты|напишите список продуктов|что у вас есть из продуктов/.test(value);
}
function recipeGenerationPrompt(ingredients: string): string {
  return "РЕЖИМ РЕЦЕПТА. Пользователь перечислил ТОЛЬКО эти продукты: "+ingredients.slice(0,1200)+". Составь один рецепт, который можно действительно приготовить из этого набора. Запрещено добавлять или подразумевать любые продукты, которых нет в списке: в том числе воду, соль, масло, перец, специи, сахар, муку, соусы и украшения. Не пиши «по вкусу», «для жарки» или «для подачи», если такого продукта нет в списке. Не используй неподходящую технологию: не вари макароны в малом количестве молока с последующим сливанием; не называй молоко водой; не предлагай жарить без масла, если это требует специальной антипригарной посуды. Количества подбери реалистичные и не приписывай пользователю точные запасы, которых он не указывал. Если подходящий способ существует только при достаточном количестве молока или другой жидкости из списка — укажи это и используй метод без сливания жидкости. Если полноценное блюдо без отсутствующих продуктов невозможно, прямо сообщи об этом вместо выдуманного рецепта. Первая строка строго «Название блюда: <название>». Далее состав (каждый ингредиент должен буквально соответствовать одному из продуктов пользователя), шаги и время. Не добавляй вступление, не спрашивай продукты повторно.";
}
async function recipeFlow(env: Env, chatId: number, pairId: number, tgId: number, author: string, text: string, history: any[]): Promise<"prompted"|"cooked"|null> {
  const lastAssistant=[...history].reverse().find((row:any)=>row.role==="assistant");
  if (lastAssistant && isRecipeIngredientsQuestion(String(lastAssistant.content||"")) && !isRecipeIntent(text)) {
    const ingredients=String(text||"").trim().slice(0,1200);
    if (ingredients.length < 2) return null;
    const answer=await chatAssistantReply(env,chatId,pairId,tgId,author,recipeGenerationPrompt(ingredients));
    await tgChatSend(env,chatId,answer);
    return "cooked";
  }
  if (isRecipeIntent(text)) {
    const answer="Конечно! Давай приготовим что-нибудь из того, что уже есть дома. Какие продукты у вас есть? Перечислите всё, что можно использовать — я подберу рецепт строго из этого списка, без дополнительных ингредиентов.";
    await env.DB.batch([
      env.DB.prepare("INSERT INTO chat_messages(chat_id,pair_id,tg_id,role,content) VALUES(?,?,?,'user',?)").bind(String(chatId),pairId,tgId,text.slice(0,1500)),
      env.DB.prepare("INSERT INTO chat_messages(chat_id,pair_id,tg_id,role,content) VALUES(?,?,0,'assistant',?)").bind(String(chatId),pairId,answer)
    ]);
    await env.DB.prepare("DELETE FROM chat_messages WHERE chat_id=? AND id NOT IN (SELECT id FROM chat_messages WHERE chat_id=? ORDER BY id DESC LIMIT 40)").bind(String(chatId),String(chatId)).run();
    await tgChatSend(env,chatId,answer);
    return "prompted";
  }
  return null;
}

function isNoteRescheduleIntent(text: string): boolean {
  return /(?:поменяй|перенеси|измени|сдвинь|перепланируй|поставь)\s+(?:дату|время|напоминание|на)/iu.test(String(text||""));
}
async function rescheduleRecentNote(env: Env, pairId: number, chatId: string | null, text: string): Promise<{title:string;dueAt:number}|null> {
  if (!isNoteRescheduleIntent(text)) return null;
  const match = String(text||"").match(/(?:^|\s)на\s+(\d{1,2})(?:-е)?(?:\s*(?:число|числа|числу))?/iu);
  if (!match) return null;
  const day = Number(match[1]);
  if (day < 1 || day > 31) return null;
  const now = Math.floor(Date.now()/1000);
  const note: any = chatId
    ? await env.DB.prepare("SELECT id,title,due_at FROM notes WHERE pair_id=? AND chat_id=? AND completed=0 AND sent_at IS NULL AND due_at>? AND created_at>=datetime('now','-1 day') ORDER BY created_at DESC,id DESC LIMIT 1").bind(pairId,chatId,now).first()
    : await env.DB.prepare("SELECT id,title,due_at FROM notes WHERE pair_id=? AND completed=0 AND sent_at IS NULL AND due_at>? AND created_at>=datetime('now','-1 day') ORDER BY created_at DESC,id DESC LIMIT 1").bind(pairId,now).first();
  if (!note) return null;
  const parts = new Intl.DateTimeFormat("en-GB",{timeZone:"Asia/Baku",year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit",hourCycle:"h23"}).formatToParts(new Date(Number(note.due_at)*1000));
  const part=(type:string)=>Number(parts.find(x=>x.type===type)?.value||0);
  const year=part("year"), month=part("month"), hour=part("hour"), minute=part("minute");
  const lastDay=new Date(Date.UTC(year,month,0)).getUTCDate();
  if(day>lastDay)return null;
  const dueAt=Math.floor(Date.UTC(year,month-1,day,hour-4,minute,0)/1000);
  if(dueAt<=now)return null;
  const updated=await env.DB.prepare("UPDATE notes SET due_at=?,sent_at=NULL WHERE id=? AND pair_id=? AND completed=0 AND sent_at IS NULL").bind(dueAt,Number(note.id),pairId).run();
  if(!updated.meta.changes)return null;
  return {title:String(note.title),dueAt};
}

async function handleCoupleGroupMessage(env: Env, msg: any): Promise<boolean> {
  let text = String(msg?.text || msg?.caption || "").trim();
  const voice = msg?.voice || msg?.audio;
  if ((!text && !voice) || msg.chat?.type === "private" || msg.from?.is_bot || !msg.from?.id) return false;
  const command = text.match(/^\/linkchat(?:@\w+)?(?:\s+(\d{8}))?\s*$/i);
  if (command) {
    if (!command[1]) { await tgChatSend(env,msg.chat.id,"Чтобы подключить этот чат, сначала напишите мне в личные сообщения команду /linkchat. Я выдам одноразовый код, который нужно отправить здесь: /linkchat 12345678."); return true; }
    const user: any = await env.DB.prepare("SELECT pair_id,name FROM users WHERE tg_id=?").bind(Number(msg.from.id)).first();
    if (!user?.pair_id) { await tgChatSend(env,msg.chat.id,"Сначала откройте приложение «Наши выходные» и убедитесь, что вы подключены к паре. Затем повторите привязку."); return true; }
    const chatId = String(msg.chat.id), now = Math.floor(Date.now()/1000);
    // Atomically bind the group and consume the one-time code in one D1 batch.
    // A SELECT followed by INSERT allowed the same code to win in two groups
    // when Telegram delivered concurrent updates.
    const linked = await env.DB.batch([
      env.DB.prepare(`INSERT INTO couple_chats(chat_id,pair_id,title,linked_by)
        SELECT ?,pair_id,?,? FROM chat_link_codes
        WHERE code=? AND created_by=? AND pair_id=? AND expires_at>?
        ON CONFLICT(chat_id) DO UPDATE SET title=excluded.title,linked_by=excluded.linked_by
        WHERE couple_chats.pair_id=excluded.pair_id`)
        .bind(chatId,String(msg.chat.title||"Наш чат").slice(0,120),Number(msg.from.id),command[1],Number(msg.from.id),Number(user.pair_id),now),
      env.DB.prepare(`DELETE FROM chat_link_codes
        WHERE code=? AND created_by=? AND pair_id=? AND expires_at>?
        AND EXISTS (SELECT 1 FROM couple_chats WHERE chat_id=? AND pair_id=? AND linked_by=?)`)
        .bind(command[1],Number(msg.from.id),Number(user.pair_id),now,chatId,Number(user.pair_id),Number(msg.from.id))
    ]);
    if (!linked[0]?.meta?.changes || !linked[1]?.meta?.changes) {
      const existingChat: any = await env.DB.prepare("SELECT pair_id FROM couple_chats WHERE chat_id=?").bind(chatId).first();
      if (existingChat && Number(existingChat.pair_id) !== Number(user.pair_id)) {
        await tgChatSend(env,msg.chat.id,"Этот чат уже подключён к другому общему пространству. Повторная привязка к другой паре заблокирована, чтобы защитить ваши данные. Сначала отвяжите прежнюю пару через поддержку.");
      } else {
        await tgChatSend(env,msg.chat.id,"Код не найден, уже использован или истёк. Получите новый код командой /linkchat в личке бота.");
      }
      return true;
    }
    await tgSend(env, Number(msg.chat.id), "Готово! Наш чат подключён к вашему общему пространству. Теперь введите /menu — появится общее меню с кнопками. После отключения режима приватности в BotFather можно писать мне обычными сообщениями без упоминания; также работают @упоминание и ответы на мои сообщения.", groupMenuMarkup(env));
    return true;
  }
  const binding: any = await env.DB.prepare("SELECT pair_id FROM couple_chats WHERE chat_id=?").bind(String(msg.chat.id)).first();
  if (!binding) return false;
  const member: any = await env.DB.prepare("SELECT tg_id FROM users WHERE tg_id=? AND pair_id=?").bind(Number(msg.from.id),Number(binding.pair_id)).first();
  if (!member) return false;
  // Keep the group-message idempotency table bounded, just like private-message processing.
  await env.DB.prepare("DELETE FROM group_task_messages WHERE created_at < datetime('now','-30 days')").run();
  if (/^\/(menu|start)(?:@\w+)?\s*$/i.test(text)) {
    await tgSend(env, Number(msg.chat.id), groupMenuText().replace("@username", "@"+env.BOT_USERNAME), groupMenuMarkup(env));
    return true;
  }
  const username = String(env.BOT_USERNAME || "").replace(/^@/,"").toLowerCase();
  const mention = !!username && text.toLowerCase().includes("@"+username);
  const replySender = msg.reply_to_message?.from;
  const repliedToBot = !!replySender && (replySender.is_bot === true || String(replySender.username || "").replace(/^@/,"").toLowerCase() === username);
  if (voice && !mention && !repliedToBot) return false;
  if (voice) {
    try {
      text = await transcribeTelegramVoice(env, voice);
    } catch (error) {
      await tgChatSend(env,msg.chat.id,error instanceof Error ? error.message : "Не получилось распознать голосовое.",msg.message_id);
      return true;
    }
  }
  const automaticTask = extractGroupTask(text);
  const noteEditIntent = isNoteRescheduleIntent(text);
  // Answer explicit requests and proactively join natural conversations about shared leisure.
  // Ordinary chatter stays silent; a short cooldown prevents the assistant from dominating the group.
  const recentConversationRows: any[] = (await env.DB.prepare("SELECT role,content FROM chat_messages WHERE chat_id=? AND created_at>=datetime('now','-25 minutes') ORDER BY id DESC LIMIT 16").bind(String(msg.chat.id)).all()).results || [];
  const recipeHistory = [...recentConversationRows].reverse();
  const lastAssistantMessage = [...recipeHistory].reverse().find((row:any)=>row.role==="assistant");
  const recipeFollowup = !!lastAssistantMessage && isRecipeIngredientsQuestion(String(lastAssistantMessage.content||""));
  const contextualFollowup = isContextualGroupFollowup(text, recentConversationRows.reverse());
  const directQuestion = isDirectGroupQuestion(text) || contextualFollowup || isRecipeIntent(text) || recipeFollowup;
  const proactiveConversation = isProactiveGroupConversation(text);
  if (proactiveConversation && !mention && !repliedToBot && !directQuestion) {
    const recentAssistant: any = await env.DB.prepare("SELECT id FROM chat_messages WHERE chat_id=? AND role='assistant' AND created_at>=datetime('now','-4 minutes') ORDER BY id DESC LIMIT 1").bind(String(msg.chat.id)).first();
    if (recentAssistant) {
      const messageId = Number(msg.message_id || 0);
      const saved = await env.DB.prepare("INSERT OR IGNORE INTO group_task_messages(chat_id,message_id) VALUES(?,?)").bind(String(msg.chat.id),messageId).run();
      if (saved.meta.changes) {
        await env.DB.prepare("INSERT INTO chat_messages(chat_id,pair_id,tg_id,role,content) VALUES(?,?,?,'user',?)")
          .bind(String(msg.chat.id),Number(binding.pair_id),Number(msg.from.id),(String(msg.from.first_name || "Участник").slice(0,60)+": "+text).slice(0,1500)).run();
        await env.DB.prepare("DELETE FROM chat_messages WHERE chat_id=? AND id NOT IN (SELECT id FROM chat_messages WHERE chat_id=? ORDER BY id DESC LIMIT 40)")
          .bind(String(msg.chat.id),String(msg.chat.id)).run();
      }
      return true;
    }
  }
  if (!mention && !repliedToBot && !automaticTask && !noteEditIntent && !directQuestion && !proactiveConversation && !/^\/(help|start)(?:@\w+)?(?:\s|$)/i.test(text)) {
    // Keep a short rolling context from the explicitly linked couple chat.
    // This lets the assistant understand follow-up questions without replying to every message.
    if (text && !text.startsWith("/") && text.length <= 1500) {
      const messageId = Number(msg.message_id || 0);
      const saved = await env.DB.prepare("INSERT OR IGNORE INTO group_task_messages(chat_id,message_id) VALUES(?,?)").bind(String(msg.chat.id),messageId).run();
      if (saved.meta.changes) {
        await env.DB.prepare("INSERT INTO chat_messages(chat_id,pair_id,tg_id,role,content) VALUES(?,?,?,'user',?)")
          .bind(String(msg.chat.id),Number(binding.pair_id),Number(msg.from.id),(String(msg.from.first_name || "Участник").slice(0,60)+": "+text).slice(0,1500)).run();
        await env.DB.prepare("DELETE FROM chat_messages WHERE chat_id=? AND id NOT IN (SELECT id FROM chat_messages WHERE chat_id=? ORDER BY id DESC LIMIT 40)")
          .bind(String(msg.chat.id),String(msg.chat.id)).run();
      }
    }
    return false;
  }
  if (/^\/(help|start)(?:@\w+)?(?:\s|$)/i.test(text)) {
    await tgChatSend(env,msg.chat.id,"Я ваш помощник по выходным! После отключения режима приватности в BotFather просто пишите мне в общий чат обычным сообщением — без @упоминания. Также можно упомянуть меня или ответить на моё сообщение. Подскажу идеи, посмотрю общие планы, календарь и погоду. Если напишете понятную задачу с датой — сохраню её в общие заметки и напомню в этом чате. Остальные изменения делаю только по вашей просьбе.");
    return true;
  }
  const botUsername = String(env.BOT_USERNAME || "").replace(/^@/, "").replace(/[^a-z0-9_]/gi, "");
  const clean = (botUsername
    ? text.replace(new RegExp("@"+botUsername, "gi"), "")
    : text).trim().slice(0,1500);
  if (!clean) { await tgChatSend(env,msg.chat.id,"Я на связи! Что хотите узнать или придумать? 😊",msg.message_id); return true; }
  const author = String(msg.from.first_name||"").slice(0,80);
  const recipeMessageId=Number(msg.message_id||0);
  if (isRecipeIntent(clean) || recipeFollowup) {
    const recipeLock=await env.DB.prepare("INSERT OR IGNORE INTO group_task_messages(chat_id,message_id) VALUES(?,?)").bind(String(msg.chat.id),recipeMessageId).run();
    if(!recipeLock.meta.changes)return true;
    try {
      await tgChatAction(env,msg.chat.id,"typing");
      const recipeResult=await recipeFlow(env,Number(msg.chat.id),Number(binding.pair_id),Number(msg.from.id),author,clean,recipeHistory);
      if(recipeResult) return true;
      await tgChatSend(env,msg.chat.id,"Напишите, пожалуйста, список продуктов через запятую — я подберу рецепт только из них.");
      return true;
    } catch(error) {
      await env.DB.prepare("DELETE FROM group_task_messages WHERE chat_id=? AND message_id=?").bind(String(msg.chat.id),recipeMessageId).run();
      throw error;
    }
  }
  if (isMovieRecommendationIntent(clean)) {
    await startMoviePicker(env,Number(msg.chat.id),Number(msg.from.id));
    return true;
  }
  const rescheduled = await rescheduleRecentNote(env,Number(binding.pair_id),String(msg.chat.id),clean);
  if(rescheduled){
    const when=new Intl.DateTimeFormat("ru-RU",{timeZone:"Asia/Baku",weekday:"long",day:"numeric",month:"long",hour:"2-digit",minute:"2-digit"}).format(new Date(rescheduled.dueAt*1000));
    const answer="Изменила дату напоминания «"+rescheduled.title+"». Теперь напомню "+when+".";
    await env.DB.batch([
      env.DB.prepare("INSERT INTO chat_messages(chat_id,pair_id,tg_id,role,content) VALUES(?,?,?,'user',?)").bind(String(msg.chat.id),Number(binding.pair_id),Number(msg.from.id),clean.slice(0,1500)),
      env.DB.prepare("INSERT INTO chat_messages(chat_id,pair_id,tg_id,role,content) VALUES(?,?,0,'assistant',?)").bind(String(msg.chat.id),Number(binding.pair_id),answer)
    ]);
    await tgChatSend(env,msg.chat.id,answer,msg.message_id);
    return true;
  }
  const task = extractGroupTask(clean);
  if(task){
    const messageId=Number(msg.message_id||0);
    const lock=await env.DB.prepare("INSERT OR IGNORE INTO group_task_messages(chat_id,message_id) VALUES(?,?)").bind(String(msg.chat.id),messageId).run();
    if(!lock.meta.changes)return true;
    const when=new Intl.DateTimeFormat("ru-RU",{timeZone:"Asia/Baku",weekday:"long",day:"numeric",month:"long",hour:"2-digit",minute:"2-digit"}).format(new Date(task.dueAt*1000));
    const answer="Добавила в общие заметки: «"+task.title+"». Напомню в этом чате "+when+". Заметку можно изменить или удалить в приложении.";
    try {
      await env.DB.batch([
        env.DB.prepare("INSERT INTO notes(pair_id,title,due_at,created_by,chat_id) VALUES(?,?,?,?,?)").bind(Number(binding.pair_id),task.title,task.dueAt,Number(msg.from.id),String(msg.chat.id)),
        env.DB.prepare("INSERT INTO chat_messages(chat_id,pair_id,tg_id,role,content) VALUES(?,?,?,'user',?)").bind(String(msg.chat.id),Number(binding.pair_id),Number(msg.from.id),clean.slice(0,1500)),
        env.DB.prepare("INSERT INTO chat_messages(chat_id,pair_id,tg_id,role,content) VALUES(?,?,0,'assistant',?)").bind(String(msg.chat.id),Number(binding.pair_id),answer)
      ]);
    } catch(error) {
      await env.DB.prepare("DELETE FROM group_task_messages WHERE chat_id=? AND message_id=?").bind(String(msg.chat.id),messageId).run();
      throw error;
    }
    await tgChatSend(env,msg.chat.id,answer,msg.message_id);
    return true;
  }
  if (isTaskIntent(clean)) {
    const messageId=Number(msg.message_id||0);
    const lock=await env.DB.prepare("INSERT OR IGNORE INTO group_task_messages(chat_id,message_id) VALUES(?,?)").bind(String(msg.chat.id),messageId).run();
    if(!lock.meta.changes)return true;
    const answer = "Поняла, это задача. На какой день и время поставить напоминание?";
    try {
      await env.DB.batch([
        env.DB.prepare("INSERT INTO chat_messages(chat_id,pair_id,tg_id,role,content) VALUES(?,?,?,'user',?)").bind(String(msg.chat.id),Number(binding.pair_id),Number(msg.from.id),clean.slice(0,1500)),
        env.DB.prepare("INSERT INTO chat_messages(chat_id,pair_id,tg_id,role,content) VALUES(?,?,0,'assistant',?)").bind(String(msg.chat.id),Number(binding.pair_id),answer)
      ]);
    } catch(error) {
      await env.DB.prepare("DELETE FROM group_task_messages WHERE chat_id=? AND message_id=?").bind(String(msg.chat.id),messageId).run();
      throw error;
    }
    await tgChatSend(env,msg.chat.id,answer,msg.message_id);
    return true;
  }
  // Prevent duplicate AI replies when Telegram retries delivery of the same update.
  const messageId=Number(msg.message_id||0);
  const lock=await env.DB.prepare("INSERT OR IGNORE INTO group_task_messages(chat_id,message_id) VALUES(?,?)").bind(String(msg.chat.id),messageId).run();
  if(!lock.meta.changes)return true;
  try {
    const startedAt = Date.now();
    await tgChatAction(env, msg.chat.id, "typing");
    const answer = await chatAssistantReply(env,msg.chat.id,Number(binding.pair_id),Number(msg.from.id),author,clean);
    console.info("Couple group assistant completed", { duration_ms: Date.now() - startedAt });
    await tgChatSend(env,msg.chat.id,voice ? "Распознала аудио: «"+clean.slice(0,500)+"»\\n\\n"+answer : answer,msg.message_id);
  } catch(error) {
    await env.DB.prepare("DELETE FROM group_task_messages WHERE chat_id=? AND message_id=?").bind(String(msg.chat.id),messageId).run();
    console.error("Couple group assistant failed",error);
    await tgChatSend(env,msg.chat.id,"Не получилось ответить из-за временной ошибки. Попробуйте упомянуть меня ещё раз.",msg.message_id);
  }
  return true;
}

async function handleTelegramPhotoMessage(env: Env, msg: any): Promise<boolean> {
  const isPhoto = Array.isArray(msg?.photo) && msg.photo.length > 0;
  const isImageDocument = String(msg?.document?.mime_type || "").startsWith("image/");
  if ((!isPhoto && !isImageDocument) || msg?.from?.is_bot || !msg?.from?.id || !msg?.chat?.id) return false;
  const chatId = Number(msg.chat.id);
  const isPrivate = msg.chat.type === "private";
  let pairId = 0;
  if (isPrivate) {
    const user: any = await env.DB.prepare("SELECT pair_id,name FROM users WHERE tg_id=?").bind(Number(msg.from.id)).first();
    if (!user?.pair_id) {
      await tgSend(env, chatId, "Сначала откройте «Наши выходные» и подключитесь к своей паре. После этого я смогу анализировать и обрабатывать фотографии.");
      return true;
    }
    pairId = Number(user.pair_id);
  } else {
    const binding: any = await env.DB.prepare("SELECT pair_id FROM couple_chats WHERE chat_id=?").bind(String(chatId)).first();
    if (!binding) return false;
    const member: any = await env.DB.prepare("SELECT tg_id FROM users WHERE tg_id=? AND pair_id=?").bind(Number(msg.from.id), Number(binding.pair_id)).first();
    if (!member) return false;
    pairId = Number(binding.pair_id);
  }
  const messageId = Number(msg.message_id || 0);
  const lock = await env.DB.prepare("INSERT OR IGNORE INTO group_task_messages(chat_id,message_id) VALUES(?,?)").bind(String(chatId), messageId).run();
  if (!lock.meta.changes) return true;
  const author = String(msg.from.first_name || "Участник").slice(0,60);
  const caption = String(msg.caption || "").trim().slice(0,1200);
  const userContent = (author + ": " + (caption ? "[фотография] " + caption : "[отправил(а) фотографию]")).slice(0,1500);
  let photoProcessed = false;
  try {
    await tgChatAction(env, chatId, "typing");
    const result = await processTelegramPhoto(env, msg);
    photoProcessed = true;
    await env.DB.prepare("INSERT INTO chat_messages(chat_id,pair_id,tg_id,role,content) VALUES(?,?,?,'user',?)").bind(String(chatId),pairId,Number(msg.from.id),userContent).run();
    const assistantContent = result.kind === "edit" ? "Обработала фотографию по запросу: " + caption : result.text;
    await env.DB.prepare("INSERT INTO chat_messages(chat_id,pair_id,tg_id,role,content) VALUES(?,?,0,'assistant',?)").bind(String(chatId),pairId,assistantContent.slice(0,3500)).run();
    await env.DB.prepare("DELETE FROM chat_messages WHERE chat_id=? AND id NOT IN (SELECT id FROM chat_messages WHERE chat_id=? ORDER BY id DESC LIMIT 40)").bind(String(chatId),String(chatId)).run();
    if (result.kind === "edit" && result.image) {
      await tgChatAction(env, chatId, "upload_photo");
      const sent = await sendTelegramPhoto(env,chatId,result.image,result.text,messageId);
      if (!sent) throw new Error("Не удалось отправить обработанную фотографию в Telegram.");
    } else {
      const answer = result.text;
      if (isPrivate) await tgSend(env,chatId,answer);
      else await tgChatSend(env,chatId,answer,messageId);
    }
    return true;
  } catch (error) {
    if (!photoProcessed) await env.DB.prepare("DELETE FROM group_task_messages WHERE chat_id=? AND message_id=?").bind(String(chatId),messageId).run();
    console.error("Telegram photo assistant failed", {chat_id:chatId,error});
    const message = error instanceof Error ? error.message : "Не получилось обработать фотографию.";
    if (isPrivate) await tgSend(env,chatId,message);
    else await tgChatSend(env,chatId,message,messageId);
    return true;
  }
}

async function handlePrivateAssistantMessage(env: Env, msg: any): Promise<boolean> {
  if (msg?.chat?.type !== "private" || msg.from?.is_bot || !msg.from?.id) return false;
  const isVoice = !!(msg.voice || msg.audio);
  let question = String(msg.text || msg.caption || "").trim();
  if (!isVoice && (!question || question.startsWith("/"))) return false;
  const user: any = await env.DB.prepare("SELECT pair_id,name FROM users WHERE tg_id=?").bind(Number(msg.from.id)).first();
  if (!user?.pair_id) { await tgSend(env, Number(msg.chat.id), "Сначала откройте «Наши выходные» и подключитесь к своей паре. После этого я смогу помогать с планами и голосовыми."); return true; }
  if (isVoice) {
    try { question = await transcribeTelegramVoice(env, msg.voice || msg.audio); }
    catch (error) { await tgSend(env, Number(msg.chat.id), error instanceof Error ? error.message : "Не получилось распознать голосовое. Попробуйте ещё раз."); return true; }
  }
  if (isMovieRecommendationIntent(question)) {
    await startMoviePicker(env,Number(msg.chat.id),Number(msg.from.id));
    return true;
  }
  const messageId = Number(msg.message_id || 0);
  // Prune old locks before claiming this update, so a cleanup failure cannot strand a fresh lock.
  await env.DB.prepare("DELETE FROM group_task_messages WHERE created_at < datetime('now','-30 days')").run();
  const lock = await env.DB.prepare("INSERT OR IGNORE INTO group_task_messages(chat_id,message_id) VALUES(?,?)").bind(String(msg.chat.id), messageId).run();
  if (!lock.meta.changes) return true;
  const recipeHistoryRows:any[]=(await env.DB.prepare("SELECT role,content FROM chat_messages WHERE chat_id=? AND created_at>=datetime('now','-25 minutes') ORDER BY id DESC LIMIT 12").bind(String(msg.chat.id)).all()).results || [];
  const recipeHistory=recipeHistoryRows.reverse();
  const lastRecipeAssistant=[...recipeHistory].reverse().find((row:any)=>row.role==="assistant");
  const recipeFollowup=!!lastRecipeAssistant && isRecipeIngredientsQuestion(String(lastRecipeAssistant.content||""));
  if(isRecipeIntent(question)||recipeFollowup){
    try{
      await tgChatAction(env,Number(msg.chat.id),"typing");
      const recipeResult=await recipeFlow(env,Number(msg.chat.id),Number(user.pair_id),Number(msg.from.id),String(msg.from.first_name||user.name||"").slice(0,80),question,recipeHistory);
      if(!recipeResult) await tgSend(env,Number(msg.chat.id),"Напишите, пожалуйста, список продуктов через запятую — я подберу рецепт только из них.");
    }catch(error){console.error("Private recipe assistant failed",error);await tgSend(env,Number(msg.chat.id),"Не получилось подобрать рецепт. Попробуйте отправить список продуктов ещё раз.");}
    return true;
  }
  const rescheduled = await rescheduleRecentNote(env,Number(user.pair_id),null,question);
  if(rescheduled){
    const when=new Intl.DateTimeFormat("ru-RU",{timeZone:"Asia/Baku",weekday:"long",day:"numeric",month:"long",hour:"2-digit",minute:"2-digit"}).format(new Date(rescheduled.dueAt*1000));
    const answer="Изменила дату напоминания «"+rescheduled.title+"». Теперь напомню "+when+".";
    await env.DB.batch([
      env.DB.prepare("INSERT INTO chat_messages(chat_id,pair_id,tg_id,role,content) VALUES(?,?,?,'user',?)").bind(String(msg.chat.id),Number(user.pair_id),Number(msg.from.id),question.slice(0,1500)),
      env.DB.prepare("INSERT INTO chat_messages(chat_id,pair_id,tg_id,role,content) VALUES(?,?,0,'assistant',?)").bind(String(msg.chat.id),Number(user.pair_id),answer)
    ]);
    await tgSend(env,Number(msg.chat.id),answer);
    return true;
  }
  const task = extractGroupTask(question);
  if (task) {
    const when = new Intl.DateTimeFormat("ru-RU", { timeZone: "Asia/Baku", weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" }).format(new Date(task.dueAt * 1000));
    const answer = "Добавила задачу: «" + task.title + "». Напоминание придёт вам обоим: " + when + ".";
    try {
      await env.DB.batch([
        env.DB.prepare("INSERT INTO notes(pair_id,title,due_at,created_by) VALUES(?,?,?,?)").bind(Number(user.pair_id), task.title, task.dueAt, Number(msg.from.id)),
        env.DB.prepare("INSERT INTO chat_messages(chat_id,pair_id,tg_id,role,content) VALUES(?,?,?,'user',?)").bind(String(msg.chat.id),Number(user.pair_id),Number(msg.from.id),question.slice(0,1500)),
        env.DB.prepare("INSERT INTO chat_messages(chat_id,pair_id,tg_id,role,content) VALUES(?,?,0,'assistant',?)").bind(String(msg.chat.id),Number(user.pair_id),answer)
      ]);
    } catch (error) {
      await env.DB.prepare("DELETE FROM group_task_messages WHERE chat_id=? AND message_id=?").bind(String(msg.chat.id), messageId).run();
      throw error;
    }
    await tgSend(env, Number(msg.chat.id), (isVoice ? "Распознала аудио: «" + question.slice(0, 500) + "»\\n\\n" : "") + answer);
    return true;
  }
  if (isTaskIntent(question)) {
    const answer = "Поняла, это задача. На какой день и время поставить напоминание?";
    try {
      await env.DB.batch([
        env.DB.prepare("INSERT INTO chat_messages(chat_id,pair_id,tg_id,role,content) VALUES(?,?,?,'user',?)").bind(String(msg.chat.id),Number(user.pair_id),Number(msg.from.id),question.slice(0,1500)),
        env.DB.prepare("INSERT INTO chat_messages(chat_id,pair_id,tg_id,role,content) VALUES(?,?,0,'assistant',?)").bind(String(msg.chat.id),Number(user.pair_id),answer)
      ]);
    } catch (error) {
      await env.DB.prepare("DELETE FROM group_task_messages WHERE chat_id=? AND message_id=?").bind(String(msg.chat.id), messageId).run();
      throw error;
    }
    await tgSend(env, Number(msg.chat.id), answer);
    return true;
  }
  try {
    const startedAt = Date.now();
    await tgChatAction(env, Number(msg.chat.id), "typing");
    const answer = await chatAssistantReply(env, Number(msg.chat.id), Number(user.pair_id), Number(msg.from.id), String(msg.from.first_name || user.name || "").slice(0, 80), question.slice(0, 1500));
    console.info("Private assistant completed", { duration_ms: Date.now() - startedAt, voice: isVoice });
    await tgSend(env, Number(msg.chat.id), (isVoice ? "Распознала аудио: «" + question.slice(0, 500) + "»\n\n" : "") + answer);
  } catch (error) {
    // Release the update lock if an unexpected database/runtime error interrupted processing.
    await env.DB.prepare("DELETE FROM group_task_messages WHERE chat_id=? AND message_id=?").bind(String(msg.chat.id), messageId).run();
    console.error("Private assistant message failed", error);
    await tgSend(env, Number(msg.chat.id), "Не получилось обработать сообщение из-за временной ошибки. Попробуйте отправить его ещё раз.");
  }
  return true;
}
async function tgEnableInlineUpdates(env: Env): Promise<boolean> {
  try {
    const response = await fetch("https://api.telegram.org/bot" + env.BOT_TOKEN + "/setWebhook", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ url: env.WEBAPP_URL.replace(/\/$/, "") + "/tg", secret_token: env.WEBHOOK_SECRET, allowed_updates: ["message", "callback_query", "inline_query"], drop_pending_updates: false })
    });
    const data: any = await response.json().catch(() => null);
    if (!response.ok || data?.ok !== true) {
      console.error("Telegram webhook setup failed", response.status, data?.description || "unknown Telegram API error");
      return false;
    }
    return true;
  } catch (error) {
    console.error("Telegram webhook setup failed", error);
    return false;
  }
}
async function handleInlineQuery(env: Env, query: any): Promise<void> {
  const queryId = String(query?.id || "");
  if (!queryId) return;
  const username = String(env.BOT_USERNAME || "KatushaPlansBot").replace(/^@/, "").replace(/[^a-z0-9_]/gi, "");
  const mention = "@" + username + " ";
  const actions = [
    { id: "movie", title: "🍿 Подобрать фильм или сериал", description: "Запустить подбор кино прямо в групповом чате", prompt: "Посоветуй фильм на вечер" },
    { id: "idea", title: "💡 Найти идею для отдыха", description: "Идея с учётом города, предпочтений и погоды", prompt: "Подбери одну конкретную идею для совместного отдыха с учётом нашего города, предпочтений, бюджета и погоды. Не выдумывай места и цены." },
    { id: "plans", title: "📅 Посмотреть наши планы", description: "Краткая сводка ближайших общих планов", prompt: "Посмотри наши ближайшие планы и свободные дни. Кратко расскажи, что уже запланировано." },
    { id: "weekend", title: "🌤️ Составить план выходных", description: "Маршрут с учётом графика пары и погоды", prompt: "Составь план ближайших свободных дней с учётом нашего графика, города и погоды. Не выдумывай места, даты и прогноз." },
    { id: "help", title: "ℹ️ Что умеет бот", description: "Показать подсказку по возможностям помощника", prompt: "Расскажи коротко, чем ты можешь помочь нам в этом чате." }
  ];
  const raw = String(query?.query || "").trim().toLowerCase().replace(/ё/g, "е");
  const aliases: Record<string, string[]> = {
    movie: ["кино", "фильм", "сериал", "посмотреть", "movie"],
    idea: ["идея", "отдых", "куда", "сходить", "заняться"],
    plans: ["план", "календар", "расписан", "дела"],
    weekend: ["выход", "маршрут", "погода", "уикенд"],
    help: ["помощ", "умеешь", "команд"]
  };
  const filtered = raw ? actions.filter(action => action.title.toLowerCase().includes(raw) || action.description.toLowerCase().includes(raw) || (aliases[action.id] || []).some(word => word.includes(raw) || raw.includes(word))) : actions;
  const selected = filtered.length ? filtered : actions;
  const results = selected.map(action => ({ type: "article", id: action.id, title: action.title, description: action.description, input_message_content: { message_text: mention + action.prompt } }));
  try {
    const response = await fetch("https://api.telegram.org/bot" + env.BOT_TOKEN + "/answerInlineQuery", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ inline_query_id: queryId, results, cache_time: 0, is_personal: true }) });
    if (!response.ok) console.error("Telegram answerInlineQuery failed", response.status, (await response.text()).slice(0, 500));
  } catch (error) { console.error("Telegram inline query response failed", error); }
}

function bakuDay(): string {
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Baku", year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(new Date());
  const part = (name: string) => parts.find(x => x.type === name)?.value || "00";
  return part("year") + "-" + part("month") + "-" + part("day");
}
function memoryAccessKey(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(24));
  return [...bytes].map(x => x.toString(16).padStart(2, "0")).join("");
}
async function captureMemoryInboxMessage(env: Env, msg: any): Promise<boolean> {
  if (msg?.chat?.type !== "private" || msg.from?.is_bot || !msg.from?.id) return false;
  const text = String(msg.text || msg.caption || "").trim();
  if (/^(?:добавь|сохрани)\s+(?:в\s+)?воспоминания(?:\s+за\s+сегодня)?[.!]?\s*$/i.test(text.replace(/ё/g,"е"))) {
    const user: any = await env.DB.prepare("SELECT pair_id FROM users WHERE tg_id=?").bind(Number(msg.from.id)).first();
    if (!user?.pair_id) { await tgSend(env, Number(msg.chat.id), "Сначала подключитесь к паре в приложении «Наши выходные»."); return true; }
    const day = bakuDay();
    const draft: any = await env.DB.prepare("INSERT INTO memory_drafts(pair_id,created_by,day,status) VALUES(?,?,?,'pending')").bind(Number(user.pair_id),Number(msg.from.id),day).run();
    const draftId = Number(draft.meta.last_row_id);
    const claimed = await env.DB.prepare("UPDATE memory_inbox SET draft_id=? WHERE pair_id=? AND day=? AND draft_id IS NULL").bind(draftId,Number(user.pair_id),day).run();
    if (!claimed.meta.changes) {
      await env.DB.prepare("DELETE FROM memory_drafts WHERE id=?").bind(draftId).run();
      await tgSend(env,Number(msg.chat.id),"За сегодня пока нечего добавлять. Пришлите мне фото, видео или текст, а затем повторите команду.");
      return true;
    }
    const rows: any[] = (await env.DB.prepare("SELECT kind,COUNT(*) n FROM memory_inbox WHERE draft_id=? GROUP BY kind").bind(draftId).all()).results;
    const counts = Object.fromEntries(rows.map(x => [String(x.kind),Number(x.n)]));
    const total = rows.reduce((n,x)=>n+Number(x.n),0);
    await tgSend(env,Number(msg.chat.id),
      "Нашла материалы за "+day+".\n\nТекстовых заметок: "+(counts.text||0)+"\nФотографий: "+(counts.photo||0)+"\nВидео: "+(counts.video||0)+"\n\nДобавить всё в общие воспоминания?",
      { inline_keyboard: [[{text:"Добавить в воспоминания",callback_data:"mem:save:"+draftId}],[{text:"Отмена",callback_data:"mem:cancel:"+draftId}]] });
    return true;
  }
  if (text.startsWith("/")) return false;
  const photo = Array.isArray(msg.photo) && msg.photo.length ? msg.photo[msg.photo.length-1] : null;
  const video = msg.video || (msg.document && /^video\//i.test(String(msg.document.mime_type||"")) ? msg.document : null);
  const imageDoc = !photo && msg.document && /^image\//i.test(String(msg.document.mime_type||"")) ? msg.document : null;
  const media = photo || video || imageDoc;
  if (!text && !media) return false;
  const user: any = await env.DB.prepare("SELECT pair_id FROM users WHERE tg_id=?").bind(Number(msg.from.id)).first();
  if (user?.pair_id) await env.DB.prepare("DELETE FROM memory_inbox WHERE day < date('now','-30 days') AND draft_id IS NULL").run();
  if (!user?.pair_id) {
    if (media) { await tgSend(env,Number(msg.chat.id),"Сначала подключитесь к паре в приложении «Наши выходные», чтобы собирать общие воспоминания."); return true; }
    return false;
  }
  const kind = photo || imageDoc ? "photo" : video ? "video" : "text";
  const fileId = media ? String(media.file_id||"") : "";
  const fileSize = Number(media?.file_size||0);
  if (fileSize > 20*1024*1024) {
    await tgSend(env,Number(msg.chat.id),"Этот файл больше 20 МБ. Без отдельного хранилища Telegram не позволяет скачать его через Bot API. Отправьте файл поменьше.");
    return true;
  }
  const content = text.slice(0,3000);
  const result = await env.DB.prepare("INSERT OR IGNORE INTO memory_inbox(pair_id,tg_id,message_id,day,kind,content,file_id,mime_type,file_size) VALUES(?,?,?,?,?,?,?,?,?)")
    .bind(Number(user.pair_id),Number(msg.from.id),Number(msg.message_id||0),bakuDay(),kind,content,fileId,String(media?.mime_type || (photo ? "image/jpeg" : "")),fileSize||null).run();
  if (result.meta.changes && media && kind === "video") {
    const inboxId = Number(result.meta.last_row_id || 0);
    await tgSend(env,Number(msg.chat.id),
      "Видео получила! Пока оно находится во временной подборке и НЕ добавлено в общие воспоминания."+(content?"\nПодпись: "+content:"")+"\n\nЧто сделать с видео?",
      { inline_keyboard: [[{text:"Сохранить в воспоминания",callback_data:"memitem:save:"+inboxId},{text:"Удалить видео",callback_data:"memitem:delete:"+inboxId}]] });
    return true;
  }
  // Telegram albums arrive as separate updates sharing media_group_id. Stage every image and do not send each one to the AI photo analyzer.
  if (result.meta.changes && media && kind === "photo" && msg.media_group_id) return true;
  return false;
}

async function handleMemoryItemCallback(env: Env, q: any): Promise<boolean> {
  const data = String(q?.data || "");
  if (!data.startsWith("memitem:")) return false;
  const match = data.match(/^memitem:(save|delete):(\\d+)$/);
  const chatId = Number(q?.message?.chat?.id || 0);
  const tgId = Number(q?.from?.id || 0);
  if (!match || !chatId || !tgId) return true;
  const itemId = Number(match[2]);
  const item: any = await env.DB.prepare("SELECT * FROM memory_inbox WHERE id=? AND tg_id=? AND kind='video' AND draft_id IS NULL").bind(itemId,tgId).first();
  if (!item) { await tgAnswerCallback(env,String(q.id),"Видео уже обработано или удалено."); return true; }
  const member: any = await env.DB.prepare("SELECT pair_id FROM users WHERE tg_id=?").bind(tgId).first();
  if (!member?.pair_id || Number(member.pair_id)!==Number(item.pair_id)) { await tgAnswerCallback(env,String(q.id),"Нет доступа к этому видео."); return true; }
  await tgAnswerCallback(env,String(q.id));
  if (match[1] === "delete") {
    await env.DB.prepare("DELETE FROM memory_inbox WHERE id=?").bind(itemId).run();
    await tgSend(env,chatId,"Видео удалено из временной подборки. В воспоминания оно не попадало.");
    return true;
  }
  const day = String(item.day || bakuDay());
  let memory: any = await env.DB.prepare("SELECT id,comment FROM memories WHERE pair_id=? AND day=? AND title='Наш день' ORDER BY id DESC LIMIT 1").bind(Number(item.pair_id),day).first();
  let memoryId: number;
  if (memory) {
    memoryId = Number(memory.id);
    const note = String(item.content || "").trim();
    const current = String(memory.comment || "");
    if (note && !current.split("\n\n").includes(note)) {
      const merged = [current,note].filter(Boolean).join("\n\n").slice(0,4000);
      await env.DB.prepare("UPDATE memories SET comment=? WHERE id=? AND pair_id=?").bind(merged,memoryId,Number(item.pair_id)).run();
    }
  } else {
    const created: any = await env.DB.prepare("INSERT INTO memories(pair_id,title,day,rating,comment,place,photo) VALUES(?, 'Наш день', ?, 5, ?, '', '')").bind(Number(item.pair_id),day,String(item.content||"")).run();
    memoryId = Number(created.meta.last_row_id);
  }
  const alreadyAttached: any = await env.DB.prepare("SELECT id FROM memory_attachments WHERE pair_id=? AND file_id=? LIMIT 1").bind(Number(item.pair_id),String(item.file_id)).first();
  if (!alreadyAttached) {
    await env.DB.prepare("INSERT INTO memory_attachments(memory_id,pair_id,kind,file_id,mime_type,access_key,caption) VALUES(?,?,?,?,?,?,?)")
      .bind(memoryId,Number(item.pair_id),"video",String(item.file_id),String(item.mime_type||"video/mp4"),memoryAccessKey(),String(item.content||"").slice(0,1000)).run();
  }
  await env.DB.prepare("DELETE FROM memory_inbox WHERE id=?").bind(itemId).run();
  await tgSend(env,chatId,"Готово! Видео сохранено в общие воспоминания за "+day+". Откройте приложение → Воспоминания.");
  return true;
}
async function handleMemoryDraftCallback(env: Env, q: any): Promise<boolean> {
  const data = String(q?.data||"");
  if (!data.startsWith("mem:")) return false;
  const chatId = Number(q?.message?.chat?.id||0), tgId = Number(q?.from?.id||0);
  const match = data.match(/^mem:(save|cancel):(\d+)$/);
  if (!chatId || !tgId || !match) return true;
  const draftId = Number(match[2]);
  const draft: any = await env.DB.prepare("SELECT * FROM memory_drafts WHERE id=? AND created_by=? AND status='pending'").bind(draftId,tgId).first();
  if (!draft) { await tgAnswerCallback(env,String(q.id),"Подборка уже обработана или устарела."); return true; }
  const member: any = await env.DB.prepare("SELECT pair_id FROM users WHERE tg_id=?").bind(tgId).first();
  if (!member?.pair_id || Number(member.pair_id)!==Number(draft.pair_id)) { await tgAnswerCallback(env,String(q.id),"Нет доступа к этой подборке."); return true; }
  await tgAnswerCallback(env,String(q.id));
  if (match[1] === "cancel") {
    await env.DB.batch([
      env.DB.prepare("UPDATE memory_inbox SET draft_id=NULL WHERE draft_id=?").bind(draftId),
      env.DB.prepare("UPDATE memory_drafts SET status='cancelled' WHERE id=?").bind(draftId)
    ]);
    await tgSend(env,chatId,"Хорошо, ничего не добавляла. Материалы остались в подборке и их можно сохранить позже.");
    return true;
  }
  const items: any[] = (await env.DB.prepare("SELECT * FROM memory_inbox WHERE draft_id=? ORDER BY id").bind(draftId).all()).results;
  if (!items.length) { await env.DB.prepare("UPDATE memory_drafts SET status='empty' WHERE id=?").bind(draftId).run(); await tgSend(env,chatId,"В подборке больше нет материалов."); return true; }
  const notes = items.filter(x=>x.content).map(x=>String(x.content).trim().slice(0,1000)).filter(Boolean);
  const comment = notes.join("\n\n").slice(0,4000);
  let memory: any = await env.DB.prepare("SELECT id,comment FROM memories WHERE pair_id=? AND day=? AND title='Наш день' ORDER BY id DESC LIMIT 1").bind(Number(draft.pair_id),String(draft.day)).first();
  let memoryId: number;
  if (memory) {
    memoryId = Number(memory.id);
    const current = String(memory.comment || "");
    const additions = notes.filter(note=>!current.split("\n\n").includes(note));
    if (additions.length) {
      const merged = [current,...additions].filter(Boolean).join("\n\n").slice(0,4000);
      await env.DB.prepare("UPDATE memories SET comment=? WHERE id=? AND pair_id=?").bind(merged,memoryId,Number(draft.pair_id)).run();
    }
  } else {
    const created: any = await env.DB.prepare("INSERT INTO memories(pair_id,title,day,rating,comment,place,photo) VALUES(?, 'Наш день', ?, 5, ?, '', '')").bind(Number(draft.pair_id),String(draft.day),comment).run();
    memoryId = Number(created.meta.last_row_id);
  }
  let addedAttachments = 0;
  for (const item of items) {
    if (!item.file_id) continue;
    const duplicate: any = await env.DB.prepare("SELECT id FROM memory_attachments WHERE pair_id=? AND file_id=? LIMIT 1").bind(Number(draft.pair_id),String(item.file_id)).first();
    if (duplicate) continue;
    await env.DB.prepare("INSERT INTO memory_attachments(memory_id,pair_id,kind,file_id,mime_type,access_key,caption) VALUES(?,?,?,?,?,?,?)")
      .bind(memoryId,Number(draft.pair_id),String(item.kind),String(item.file_id),String(item.mime_type||""),memoryAccessKey(),String(item.content||"").slice(0,1000)).run();
    addedAttachments++;
  }
  await env.DB.batch([
    env.DB.prepare("UPDATE memory_drafts SET status='saved' WHERE id=?").bind(draftId),
    env.DB.prepare("DELETE FROM memory_inbox WHERE draft_id=?").bind(draftId)
  ]);
  await tgSend(env,chatId,"Готово! Добавила в общие воспоминания за "+draft.day+". Новых вложений: "+addedAttachments+". Откройте приложение → Воспоминания.");
  return true;
}
async function serveMemoryMedia(env: Env, key: string): Promise<Response> {
  const row: any = await env.DB.prepare("SELECT file_id,mime_type FROM memory_attachments WHERE access_key=?").bind(key).first();
  if (!row?.file_id) return new Response("Not found",{status:404});
  const infoResponse = await fetch("https://api.telegram.org/bot"+env.BOT_TOKEN+"/getFile?file_id="+encodeURIComponent(String(row.file_id)));
  const info: any = await infoResponse.json().catch(()=>null);
  const filePath = info?.result?.file_path;
  if (!infoResponse.ok || !info?.ok || !filePath) return new Response("Media unavailable",{status:502});
  const mediaResponse = await fetch("https://api.telegram.org/file/bot"+env.BOT_TOKEN+"/"+filePath);
  if (!mediaResponse.ok) return new Response("Media unavailable",{status:502});
  const length = Number(mediaResponse.headers.get("Content-Length")||0);
  if (length > 20*1024*1024) return new Response("File too large",{status:413});
  return new Response(mediaResponse.body,{headers:{"Content-Type":String(row.mime_type||"application/octet-stream"),"Cache-Control":"private, max-age=300","X-Content-Type-Options":"nosniff"}});
}

async function webhook(req: Request, env: Env) {
  if (!env.WEBHOOK_SECRET || req.headers.get("X-Telegram-Bot-Api-Secret-Token") !== env.WEBHOOK_SECRET) return new Response("forbidden", { status: 403 });
  let upd: any;
  try { upd = parseTelegramUpdate(await req.text(), req.headers.get("Content-Length")); }
  catch (error) {
    const tooLarge = error instanceof Error && error.message.includes("too large");
    return new Response(tooLarge ? "payload too large" : "invalid update", { status: tooLarge ? 413 : 400 });
  }
  if (upd.inline_query) { await handleInlineQuery(env, upd.inline_query); return new Response("ok"); }
  const msg = upd.message;
  if (upd.callback_query && await handleMemoryItemCallback(env, upd.callback_query)) return new Response("ok");
  if (upd.callback_query && await handleMemoryDraftCallback(env, upd.callback_query)) return new Response("ok");
  if (upd.callback_query && await handleMoviePickerCallback(env, upd.callback_query)) return new Response("ok");
  if (upd.callback_query && await handleGroupMenuCallback(env, upd.callback_query)) return new Response("ok");
  if (msg?.chat?.type === "private" && /^\/linkchat(?:@\w+)?\s*$/i.test(String(msg.text || ""))) {
    const linked = await createChatLinkCode(env,Number(msg.from?.id));
    if (!linked) { await tgSend(env,msg.chat.id,"Сначала откройте приложение «Наши выходные» и подключитесь к своей паре. После этого я смогу связать общий чат."); return new Response("ok"); }
    await tgSend(env,msg.chat.id,"Код для подключения общего чата:\n\n"+linked.code+"\n\nДобавьте меня в ваш групповой чат и отправьте там:\n/linkchat "+linked.code+"\n\nКод действует 10 минут и привязывает только чат, в котором вы сами отправите команду.");
    return new Response("ok");
  }
  if (msg?.chat?.type === "private" && /^\/(help|plan|ideas|movie)(?:@\w+)?(?:\s|$)/i.test(String(msg.text || ""))) {
    const command = String(msg.text).trim().split(/[\s@]/)[0].toLowerCase();
    if (command === "/movie") { await startMoviePicker(env,Number(msg.chat.id),Number(msg.from.id)); return new Response("ok"); }
    if (command === "/help") {
      await tgSetMenuButton(env, msg.chat.id);
      await tgSetCommands(env, msg.chat.id);
      await tgSend(env, msg.chat.id, "Я — ваш помощник по выходным.\n\n• /ideas — предложу идею для совместного отдыха с учётом ваших предпочтений и бюджета.\n• /movie — подберу фильм или сериал с рейтингом TMDB.\n• /plan — посмотрю ближайшие планы и помогу придумать программу.\n• /linkchat — подключу общий чат, где можно обращаться ко мне через @KatushaPlansBot.\n\nМожно писать обычным текстом или отправлять короткие голосовые. Задачи с датой и временем я могу сохранить и прислать напоминание.");
      return new Response("ok");
    }
    const user: any = await env.DB.prepare("SELECT pair_id,name FROM users WHERE tg_id=?").bind(Number(msg.from?.id)).first();
    if (!user?.pair_id) {
      await tgSend(env, msg.chat.id, "Сначала подключитесь к своей паре через приложение «Наши выходные». После этого я смогу учитывать ваш общий календарь и предпочтения.");
      return new Response("ok");
    }
    const prompt = command === "/ideas"
      ? "Подбери одну конкретную идею для совместного отдыха. Учитывай наш город, сохранённые предпочтения, бюджет, уже посещённые места и погоду. Не выдумывай адреса, цены и факты."
      : "Посмотри наши ближайшие планы и свободные дни по общему графику. Кратко расскажи, что уже запланировано, и предложи следующий полезный шаг. Не выдумывай даты и события.";
    try {
      await tgChatAction(env, Number(msg.chat.id), "typing");
      const answer = await chatAssistantReply(env, Number(msg.chat.id), Number(user.pair_id), Number(msg.from.id), String(msg.from.first_name || user.name || "").slice(0, 80), prompt);
      await tgSend(env, Number(msg.chat.id), answer);
    } catch (error) {
      console.error("Private bot command failed", error);
      await tgSend(env, Number(msg.chat.id), "Не получилось выполнить команду. Попробуйте ещё раз чуть позже.");
    }
    return new Response("ok");
  }
  if (msg?.chat?.type === "private" && await captureMemoryInboxMessage(env,msg)) return new Response("ok");
  if (msg && await handleTelegramPhotoMessage(env,msg)) return new Response("ok");
  if (msg?.chat?.type === "private" && (msg?.voice || msg?.audio || msg?.text) && await handlePrivateAssistantMessage(env,msg)) return new Response("ok");
  if (msg && await handleCoupleGroupMessage(env,msg)) return new Response("ok");
  // One-off reminder delivery test, callable only by configured admins in a private chat.
  if (msg?.text?.trim().split("@")[0] === "/testreminders" && msg.chat?.type === "private" &&
      (env.ADMIN_TG_IDS || "").split(",").map(x => x.trim()).includes(String(msg.from?.id))) {
    const adminId = Number(msg.from.id);
    const admin: any = await env.DB.prepare("SELECT pair_id FROM users WHERE tg_id=?").bind(adminId).first();
    if (!admin?.pair_id) {
      await tgSend(env, msg.chat.id, "Не нашёл вашу пару в базе. Откройте приложение и повторите команду.");
      return new Response("ok");
    }
    const recipients = await env.DB.prepare("SELECT tg_id FROM users WHERE pair_id=? AND notify=1").bind(admin.pair_id).all();
    const testText = "🔔 Тестовое уведомление от «Наши выходные». Напоминания о выходных подключены.";
    let sent = 0, failed = 0;
    for (const recipient of recipients.results as any[]) {
      if (await tgSend(env, Number(recipient.tg_id), testText)) sent++; else failed++;
    }
    await tgSend(env, msg.chat.id, `Проверка завершена. Доставлено: ${sent}. Не доставлено: ${failed}. Получатели — участники пары с включёнными уведомлениями.`);
    return new Response("ok");
  }
  if (msg?.text?.startsWith("/start") && msg.chat?.type === "private") {
    await tgEnableInlineUpdates(env);
    const arg = msg.text.split(" ")[1]; const url = env.WEBAPP_URL + (arg && arg !== "group_menu" && /^\w+$/.test(arg) ? `?join=${arg}` : "");
    await tgSetMenuButton(env, msg.chat.id);
    await tgSetCommands(env, msg.chat.id);
    await tgSend(env, msg.chat.id, "Привет! Я ваш помощник по совместным выходным.\n\nМогу подобрать идею, посмотреть ближайшие планы, учесть погоду, сохранить задачу и напомнить о ней. Просто напишите мне обычным сообщением или выберите команду в меню.\n\nПриложение всегда открывается кнопкой в меню чата.\n\nА если хочется просто устроить кино-вечер — нажми «Что посмотреть?».", { inline_keyboard: [[{ text: "🍿 Что посмотреть?", callback_data: "movie:restart" }],[{ text: "Открыть «Наши выходные»", web_app: { url } }]] });
  }
  return new Response("ok");
}

async function dueNotes(env: Env) {
  // Delivery state is separate from the old lock table: a claimed delivery is
  // not considered sent until Telegram confirms success.
  await env.DB.prepare(`CREATE TABLE IF NOT EXISTS note_delivery_state (
    note_id INTEGER NOT NULL, tg_id INTEGER NOT NULL,
    status TEXT NOT NULL DEFAULT 'pending',
    locked_until INTEGER NOT NULL DEFAULT 0,
    sent_at TEXT,
    PRIMARY KEY(note_id,tg_id)
  )`).run();
  await env.DB.prepare("DELETE FROM note_delivery_state WHERE status='sent' AND sent_at < datetime('now','-90 days')").run();
  const now = Math.floor(Date.now()/1000);
  const due: any[] = (await env.DB.prepare("SELECT id,pair_id,title,due_at,chat_id FROM notes WHERE completed=0 AND sent_at IS NULL AND due_at<=? ORDER BY due_at LIMIT 100").bind(now).all()).results;
  for (const note of due) {
    const members: any[] = (await env.DB.prepare("SELECT tg_id,notify FROM users WHERE pair_id=?").bind(note.pair_id).all()).results;
    const recipients = members.filter(member => Number(member.notify ?? 1) === 1);
    if (!recipients.length) {
      await env.DB.prepare("UPDATE notes SET sent_at=CURRENT_TIMESTAMP WHERE id=? AND sent_at IS NULL").bind(note.id).run();
      continue;
    }
    const date = new Date(Number(note.due_at)*1000);
    const when = new Intl.DateTimeFormat("ru-RU",{timeZone:"Asia/Baku",weekday:"long",day:"numeric",month:"long",hour:"2-digit",minute:"2-digit"}).format(date);
    const groupDelivery = !!note.chat_id && recipients.length === members.length;
    const targets = groupDelivery ? [{tg_id:0}] : recipients;
    for (const recipient of targets) {
      const tgId = Number(recipient.tg_id);
      // A short lease prevents overlapping cron invocations. Expired leases
      // are retried; a row is final only after Telegram confirms delivery.
      const leaseUntil = now + 120;
      const claim = await env.DB.prepare(`INSERT INTO note_delivery_state(note_id,tg_id,status,locked_until)
        VALUES(?,?,'pending',?)
        ON CONFLICT(note_id,tg_id) DO UPDATE SET locked_until=excluded.locked_until
        WHERE note_delivery_state.status!='sent' AND note_delivery_state.locked_until < ?`)
        .bind(note.id,tgId,leaseUntil,now).run();
      if (!claim.meta.changes) continue;
      let sent = false;
      try {
        sent = groupDelivery
          ? await tgChatSend(env,Number(note.chat_id),"🔔 Напоминание для вас двоих:\n"+note.title+"\n\n"+when)
          : await tgSend(env,Number(recipient.tg_id),"🔔 Напоминание\n"+note.title+"\n\n"+when);
      } catch (error) {
        console.error("Note reminder delivery failed", {note_id:note.id,tg_id:tgId,error});
      }
      if (sent) {
        await env.DB.prepare("UPDATE note_delivery_state SET status='sent',sent_at=CURRENT_TIMESTAMP,locked_until=0 WHERE note_id=? AND tg_id=?").bind(note.id,tgId).run();
      } else {
        await env.DB.prepare("UPDATE note_delivery_state SET locked_until=0 WHERE note_id=? AND tg_id=? AND status!='sent'").bind(note.id,tgId).run();
      }
    }
    const delivered: any = await env.DB.prepare("SELECT COUNT(*) n FROM note_delivery_state WHERE note_id=? AND status='sent'").bind(note.id).first();
    if (Number(delivered?.n||0) >= targets.length) {
      await env.DB.prepare("UPDATE notes SET sent_at=CURRENT_TIMESTAMP WHERE id=? AND sent_at IS NULL").bind(note.id).run();
    }
  }
}

async function sendScheduledReminder(env: Env, pairId: number, tgId: number, day: string, kind: string, message: string): Promise<boolean> {
  // The state table is initialized once per scheduled pipeline, not once per recipient.
  const now = Math.floor(Date.now() / 1000);
  const claim = await env.DB.prepare(`INSERT INTO scheduled_reminder_state(pair_id,tg_id,day,kind,status,locked_until)
    VALUES(?,?,?,?,'pending',?)
    ON CONFLICT(pair_id,tg_id,day,kind) DO UPDATE SET locked_until=excluded.locked_until
    WHERE scheduled_reminder_state.status!='sent' AND scheduled_reminder_state.locked_until < ?`)
    .bind(pairId,tgId,day,kind,now+300,now).run();
  if (!claim.meta.changes) return false;
  let sent = false;
  try { sent = await tgSend(env,tgId,message); }
  catch (error) { console.error("Scheduled reminder send failed",{pair_id:pairId,tg_id:tgId,kind,error}); }
  if (sent) {
    await env.DB.prepare("UPDATE scheduled_reminder_state SET status='sent',sent_at=CURRENT_TIMESTAMP,locked_until=0 WHERE pair_id=? AND tg_id=? AND day=? AND kind=?")
      .bind(pairId,tgId,day,kind).run();
  } else {
    await env.DB.prepare("UPDATE scheduled_reminder_state SET locked_until=0 WHERE pair_id=? AND tg_id=? AND day=? AND kind=? AND status!='sent'")
      .bind(pairId,tgId,day,kind).run();
  }
  return sent;
}

async function reminders(env: Env) {
  await env.DB.prepare(`CREATE TABLE IF NOT EXISTS scheduled_reminder_state (
    pair_id INTEGER NOT NULL, tg_id INTEGER NOT NULL, day TEXT NOT NULL, kind TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'pending', locked_until INTEGER NOT NULL DEFAULT 0,
    sent_at TEXT, PRIMARY KEY(pair_id,tg_id,day,kind)
  )`).run();
  const pairs: any[] = (await env.DB.prepare("SELECT id,start_date,lat,lon FROM pairs").all()).results, t = todayN();
  for (const p of pairs) {
    const [a, b] = await status(env, p.id, p.start_date, [t, t + 1]);
    const users: any[] = (await env.DB.prepare("SELECT tg_id FROM users WHERE pair_id=? AND notify=1").bind(p.id).all()).results;
    let notice: { text: string; day: string; kind: string } | null = null;
    if (a.status === "work" && b.status === "rest") {
      notice = { text: "Завтра начинаются выходные: самое время выбрать план.", day: b.day, kind: "weekend_start" };
    } else if (a.status === "rest") {
      const pl: any = await env.DB.prepare("SELECT title FROM plans WHERE pair_id=? AND day=? AND status='confirmed'").bind(p.id, a.day).first();
      if (pl) notice = { text: `Сегодня по плану: ${pl.title}.`, day: a.day, kind: "confirmed_plan" };
      if (!notice && p.lat != null) {
        try {
          const d = (await weather(p.lat, p.lon)).daily;
          if ((d.precipitation_probability_max[0] ?? 0) >= 60) notice = {
            text: "Сегодня высока вероятность осадков: откройте приложение и подберите план для непогоды.",
            day: a.day, kind: "rainy_day"
          };
        } catch { /* погода недоступна */ }
      }
    }
    if (!notice) continue;
    for (const u of users) {
      await sendScheduledReminder(env,Number(p.id),Number(u.tg_id),notice.day,notice.kind,notice.text);
    }
  }
}


async function importantDateReminders(env: Env) {
  await env.DB.prepare(`CREATE TABLE IF NOT EXISTS scheduled_reminder_state (
    pair_id INTEGER NOT NULL, tg_id INTEGER NOT NULL, day TEXT NOT NULL, kind TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'pending', locked_until INTEGER NOT NULL DEFAULT 0,
    sent_at TEXT, PRIMARY KEY(pair_id,tg_id,day,kind)
  )`).run();
  const parts=new Intl.DateTimeFormat("en-GB",{timeZone:"Asia/Baku",year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(new Date());
  const part=(type:string)=>parts.find(x=>x.type===type)?.value||"00";
  const today=part("year")+"-"+part("month")+"-"+part("day"), todayNum=Date.UTC(Number(part("year")),Number(part("month"))-1,Number(part("day")));
  // Keep the idempotency table bounded; old calendar occurrences are no longer retryable.
  await env.DB.prepare("DELETE FROM scheduled_reminder_state WHERE day < date('now','-90 days') AND locked_until < CAST(strftime('%s','now') AS INTEGER)").run();
  const events:any[]=(await env.DB.prepare("SELECT * FROM important_dates").all()).results;
  for(const event of events){
    let target=String(event.event_date||"");
    if(event.repeat_yearly){const monthDay=target.slice(5);target=yearlyOccurrence(target,Number(part("year")))||"";if(target&&target<today)target=yearlyOccurrence("2000-"+monthDay,Number(part("year"))+1)||"";}
    if(!isDay(target)||(!event.repeat_yearly&&target<today))continue;
    const diff=Math.round((Date.UTC(Number(target.slice(0,4)),Number(target.slice(5,7))-1,Number(target.slice(8,10)))-todayNum)/86400000);
    if(diff!==Number(event.remind_days||0))continue;
    const users:any[]=(await env.DB.prepare("SELECT tg_id FROM users WHERE pair_id=? AND notify=1").bind(event.pair_id).all()).results;
    for(const user of users){
      const kind="important_date_"+event.id;
      const when=diff===0?"сегодня":diff===1?"завтра":"через "+diff+" дн.";
      await sendScheduledReminder(env,Number(event.pair_id),Number(user.tg_id),target,kind,"Важная дата "+when+": "+event.title+". Откройте «Наши выходные», чтобы подготовиться.");
    }
  }
}


async function monthlyCoupleRecap(env: Env) {
  await env.DB.prepare(`CREATE TABLE IF NOT EXISTS group_monthly_recap_state (
    chat_id TEXT NOT NULL, month TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'pending',
    sent_at TEXT, PRIMARY KEY(chat_id,month)
  )`).run();
  const parts = new Intl.DateTimeFormat("en-GB",{timeZone:"Asia/Baku",year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit",hourCycle:"h23"}).formatToParts(new Date());
  const part=(type:string)=>parts.find(x=>x.type===type)?.value||"00";
  if(part("day")!=="01" || Number(part("hour"))!==10 || Number(part("minute"))>10) return;
  const currentYear=Number(part("year")),currentMonth=Number(part("month"));
  const previous=new Date(Date.UTC(currentYear,currentMonth-2,1));
  const month=previous.toISOString().slice(0,7),start=month+"-01";
  const next=new Date(Date.UTC(previous.getUTCFullYear(),previous.getUTCMonth()+1,1)).toISOString().slice(0,10);
  const monthLabel=new Intl.DateTimeFormat("ru-RU",{timeZone:"Asia/Baku",month:"long",year:"numeric"}).format(new Date(start+"T12:00:00+04:00"));
  const chats:any[]=(await env.DB.prepare("SELECT chat_id,pair_id FROM couple_chats").all()).results;
  for(const chat of chats){
    const chatId=String(chat.chat_id),pairId=Number(chat.pair_id);
    const claim=await env.DB.prepare("INSERT OR IGNORE INTO group_monthly_recap_state(chat_id,month,status) VALUES(?,?,'pending')").bind(chatId,month).run();
    if(!claim.meta.changes) continue;
    try{
      const [memory,plan,places,photos,videos]=await Promise.all([
        env.DB.prepare("SELECT COUNT(*) n FROM memories WHERE pair_id=? AND day>=? AND day<?").bind(pairId,start,next).first<any>(),
        env.DB.prepare("SELECT COUNT(*) n FROM plans WHERE pair_id=? AND day>=? AND day<?").bind(pairId,start,next).first<any>(),
        env.DB.prepare("SELECT COUNT(*) n FROM place_reviews WHERE pair_id=? AND substr(created_at,1,10)>=? AND substr(created_at,1,10)<?").bind(pairId,start,next).first<any>(),
        env.DB.prepare("SELECT COUNT(*) n FROM memory_attachments a JOIN memories m ON m.id=a.memory_id WHERE a.pair_id=? AND m.day>=? AND m.day<? AND a.kind='photo'").bind(pairId,start,next).first<any>(),
        env.DB.prepare("SELECT COUNT(*) n FROM memory_attachments a JOIN memories m ON m.id=a.memory_id WHERE a.pair_id=? AND m.day>=? AND m.day<? AND a.kind='video'").bind(pairId,start,next).first<any>()
      ]);
      const m=Number(memory?.n||0),p=Number(plan?.n||0),v=Number(places?.n||0),ph=Number(photos?.n||0),vi=Number(videos?.n||0);
      const total=m+p+v;
      const plural=(n:number,one:string,few:string,many:string)=>n%10===1&&n%100!==11?one:n%10>=2&&n%10<=4&&(n%100<12||n%100>14)?few:many;
      const lines=["💛 ИТОГИ ВАШЕГО МЕСЯЦА","\n"+monthLabel.charAt(0).toLocaleUpperCase("ru-RU")+monthLabel.slice(1)+" — ещё одна глава вашей общей истории."];
      if(total){
        lines.push("\nЗа месяц вы сохранили:");
        if(m) lines.push("• "+m+" "+plural(m,"воспоминание","воспоминания","воспоминаний"));
        if(p) lines.push("• "+p+" "+plural(p,"совместный план","совместных плана","совместных планов"));
        if(v) lines.push("• "+v+" "+plural(v,"оценённое место","оценённых места","оценённых мест"));
        if(ph+vi) lines.push("• "+(ph+vi)+" "+plural(ph+vi,"медиафайл","медиафайла","медиафайлов")+" — "+ph+" фото и "+vi+" видео");
        lines.push("\nКаждая запись — маленькая часть вашей истории. Загляните в «Воспоминания», чтобы перечитать этот месяц: https://nashi-vyhodnye.d82874668.workers.dev");
      }else{
        lines.push("\nВ прошлом месяце пока нет сохранённых записей. Пусть следующий будет полон новых прогулок, открытий и моментов вдвоём.");
      }
      const sent=await tgChatSend(env,Number(chat.chat_id),lines.join("\n"));
      if(sent) await env.DB.prepare("UPDATE group_monthly_recap_state SET status='sent',sent_at=CURRENT_TIMESTAMP WHERE chat_id=? AND month=?").bind(chatId,month).run();
      else await env.DB.prepare("DELETE FROM group_monthly_recap_state WHERE chat_id=? AND month=?").bind(chatId,month).run();
    }catch(error){
      console.error("Monthly couple recap failed",chatId,error);
      await env.DB.prepare("DELETE FROM group_monthly_recap_state WHERE chat_id=? AND month=?").bind(chatId,month).run();
    }
  }
}


async function weeklyWishNudge(env: Env) {
  await env.DB.prepare(`CREATE TABLE IF NOT EXISTS group_weekly_wish_nudge_state (
    chat_id TEXT NOT NULL, wish_id INTEGER NOT NULL, week TEXT NOT NULL,
    sent_at TEXT, PRIMARY KEY(chat_id,wish_id,week)
  )`).run();
  const parts = new Intl.DateTimeFormat("en-GB",{timeZone:"Asia/Baku",year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit",hourCycle:"h23"}).formatToParts(new Date());
  const part=(type:string)=>parts.find(x=>x.type===type)?.value||"00";
  const date=part("year")+"-"+part("month")+"-"+part("day");
  const hour=Number(part("hour")), minute=Number(part("minute"));
  if(new Date(date+"T12:00:00+04:00").getDay()!==6 || hour!==11 || minute>10) return;
  const weekStart=new Date(date+"T12:00:00+04:00");
  weekStart.setDate(weekStart.getDate()-((weekStart.getDay()+6)%7));
  const week=weekStart.toISOString().slice(0,10);
  const chats:any[]=(await env.DB.prepare("SELECT cc.chat_id,cc.pair_id,p.city,p.start_date,p.lat,p.lon FROM couple_chats cc JOIN pairs p ON p.id=cc.pair_id").all()).results;
  for(const chat of chats){
    const chatId=String(chat.chat_id), pairId=Number(chat.pair_id);
    const wish:any=await env.DB.prepare(`SELECT id,title,description,category,progress,target_date,created_at
      FROM wishmap_items WHERE pair_id=? AND kind='wish' AND completed=0 AND progress<100
        AND created_at<=datetime('now','-14 days')
      ORDER BY created_at ASC,id ASC LIMIT 1`).bind(pairId).first();
    if(!wish) continue;
    const claim=await env.DB.prepare("INSERT OR IGNORE INTO group_weekly_wish_nudge_state(chat_id,wish_id,week) VALUES(?,?,?)").bind(chatId,Number(wish.id),week).run();
    if(!claim.meta.changes) continue;
    try{
      let details:any={};
      try{details=JSON.parse(String(wish.description||"{}"))||{};}catch{}
      const title=String(wish.title||"ваша общая мечта").replace(/[<>]/g,"").slice(0,120);
      const category=String(details.category||details.cat||wish.category||"").toLocaleLowerCase("ru");
      const description=String(details.note||details.description||"").slice(0,300);
      const progress=Math.max(0,Math.min(100,Number(details.progress??details.prog??wish.progress)||0));
      const budget:any=await env.DB.prepare("SELECT value FROM couple_preferences WHERE pair_id=? AND kind='budget' ORDER BY created_at DESC,id DESC LIMIT 1").bind(pairId).first();
      const budgetText=String(budget?.value||"").trim();
      const todayNumber=dnum(date);
      const upcoming=await status(env,pairId,String(chat.start_date||date),Array.from({length:7},(_,i)=>todayNumber+i));
      const planRows:any[]=(await env.DB.prepare("SELECT day FROM plans WHERE pair_id=? AND day>=? AND day<=?").bind(pairId,date,upcoming[6]?.day||date).all()).results;
      const busy=new Set(planRows.map(x=>String(x.day)));
      const freeDay=upcoming.find(x=>(x.status==="rest"||x.status==="vacation")&&!busy.has(x.day));
      let forecastText="";
      let weatherSuitable=true;
      if(freeDay && chat.lat!=null && chat.lon!=null){
        try{
          const forecast=await weather(Number(chat.lat),Number(chat.lon));
          const i=(forecast.daily?.time||[]).indexOf(freeDay.day);
          if(i>=0){
            const code=Number(forecast.daily.weather_code[i]);
            const rain=Number(forecast.daily.precipitation_probability_max?.[i]||0);
            const wind=Number(forecast.daily.wind_speed_10m_max?.[i]||0);
            const max=forecast.daily.temperature_2m_max?.[i];
            weatherSuitable=rain<50&&wind<40&&code<61&&!(code>=71&&code<=86)&&code<95;
            forecastText=" На "+freeDay.day+" прогноз: "+weatherDescription(code)+", до "+max+"°C"+(rain?" и вероятность осадков "+rain+"%":"")+".";
          }
        }catch(error){console.warn("Wish nudge weather unavailable",pairId,error);}
      }
      const lower=(title+" "+category+" "+description).toLocaleLowerCase("ru");
      let step="";
      if(/путешеств|поезд|отпуск|тур|съездить|слетать|море|другой город/.test(lower)){
        step="Первый шаг на 10 минут: выбрать примерные даты и сравнить два варианта дороги. Пока без бронирования.";
      }else if(/купить|покупк|приобрести|машин|телефон|техник|вещь/.test(lower)){
        step="Первый шаг: определить комфортный предел бюджета и посмотреть 2–3 варианта, не покупая сразу.";
      }else if(/ресторан|кафе|ужин|завтрак|попробовать кухн|дегустац/.test(lower)){
        step="Первый шаг: сохранить три подходящих места и выбрать одно, которое хочется посетить первым.";
      }else if(/дом|ремонт|обустро|интерьер|комнат/.test(lower)){
        step="Первый шаг: выбрать одну небольшую часть задачи и прикинуть, что можно сделать за час.";
      }else if(/выуч|изуч|курс|язык|научиться|обучен/.test(lower)){
        step="Первый шаг: найти один короткий вводный урок и выделить на него 15 минут.";
      }else if(/прогул|пикник|пляж|парк|велосипед|поход|природ/.test(lower)){
        step=weatherSuitable
          ? "Первый шаг: выбрать короткий маршрут и договориться, сколько времени хотите провести на прогулке."
          : "Пока погода не очень подходит для долгой прогулки. Первый шаг: сохранить маршрут и выбрать запасной вариант в помещении.";
      }else{
        step="Первый шаг на 10–15 минут: вместе решить, какое самое маленькое действие приблизит вас к этой цели, и записать его.";
      }
      const dateText=freeDay?" Ближайший свободный день по вашему графику — "+freeDay.day+".":" На ближайшую неделю свободный день по графику пока не нашёлся — можно пока сделать небольшой подготовительный шаг.";
      const budgetLine=budgetText?" Учту ваш сохранённый ориентир по бюджету: "+budgetText+".":"";
      const detailsLine=description?"\nИз заметки: "+description:"";
      const message="💛 Кажется, у этой общей мечты давно не было маленького шага\n\n«"+title+"»\nПрогресс: "+progress+"%."+detailsLine+"\n\n"+step+dateText+forecastText+budgetLine+"\n\nЕсли идея подходит, напишите — помогу составить конкретный план. Ничего не добавляю без вашего согласия.";
      const sent=await tgChatSend(env,Number(chat.chat_id),message);
      if(sent) await env.DB.prepare("UPDATE group_weekly_wish_nudge_state SET sent_at=CURRENT_TIMESTAMP WHERE chat_id=? AND wish_id=? AND week=?").bind(chatId,Number(wish.id),week).run();
      else await env.DB.prepare("DELETE FROM group_weekly_wish_nudge_state WHERE chat_id=? AND wish_id=? AND week=?").bind(chatId,Number(wish.id),week).run();
    }catch(error){
      console.error("Weekly wish nudge failed",chatId,wish.id,error);
      await env.DB.prepare("DELETE FROM group_weekly_wish_nudge_state WHERE chat_id=? AND wish_id=? AND week=?").bind(chatId,Number(wish.id),week).run();
    }
  }
}

async function eveningMemoryNudge(env: Env) {
  await env.DB.prepare(`CREATE TABLE IF NOT EXISTS group_evening_nudge_state (
    chat_id TEXT NOT NULL, day TEXT NOT NULL, sent_at TEXT,
    PRIMARY KEY(chat_id,day)
  )`).run();
  const parts = new Intl.DateTimeFormat("en-GB",{timeZone:"Asia/Baku",year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit",hourCycle:"h23"}).formatToParts(new Date());
  const part=(type:string)=>parts.find(x=>x.type===type)?.value||"00";
  const day=part("year")+"-"+part("month")+"-"+part("day");
  const hour=Number(part("hour")), minute=Number(part("minute"));
  if(hour!==20 || minute>10) return;
  const chats:any[]=(await env.DB.prepare("SELECT chat_id,pair_id FROM couple_chats").all()).results;
  for(const chat of chats){
    const chatId=String(chat.chat_id), pairId=Number(chat.pair_id);
    const existing=await env.DB.prepare("SELECT sent_at FROM group_evening_nudge_state WHERE chat_id=? AND day=?").bind(chatId,day).first();
    if(existing) continue;
    const pending:any=await env.DB.prepare("SELECT COUNT(*) n FROM memory_inbox WHERE pair_id=? AND day=? AND draft_id IS NULL").bind(pairId,day).first();
    const count=Number(pending?.n||0);
    if(count<1) continue;
    const message="🌙 НЕ ЗАБУДЬТЕ СОХРАНИТЬ МОМЕНТЫ ДНЯ\n\nЗа сегодня у вас накопилось материалов: "+count+". Фото, видео и заметки можно собрать в общую историю пары командой «Добавь в воспоминания за сегодня».\n\nНичего не пропадёт — материалы останутся в чате, пока вы не добавите их в воспоминания.";
    const sent=await tgChatSend(env,Number(chat.chat_id),message);
    if(sent) await env.DB.prepare("INSERT OR IGNORE INTO group_evening_nudge_state(chat_id,day,sent_at) VALUES(?,?,CURRENT_TIMESTAMP)").bind(chatId,day).run();
  }
}


function decodeXmlText(value: string): string {
  return value.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g,"$1").replace(/<[^>]*>/g," ").replace(/&amp;/g,"&").replace(/&quot;/g,'"').replace(/&#39;|&apos;/g,"'").replace(/&lt;/g,"<").replace(/&gt;/g,">").replace(/&#(\d+);/g,(_,n)=>String.fromCodePoint(Number(n))).replace(/\s+/g," ").trim();
}

function morningBestWeatherWindow(hourly: any, day: string): string {
  const times: string[] = Array.isArray(hourly?.time) ? hourly.time : [];
  const rain: number[] = Array.isArray(hourly?.precipitation_probability) ? hourly.precipitation_probability : [];
  const wind: number[] = Array.isArray(hourly?.wind_speed_10m) ? hourly.wind_speed_10m : [];
  const temps: number[] = Array.isArray(hourly?.temperature_2m) ? hourly.temperature_2m : [];
  const candidates = times.map((time, i) => ({ time, i, rain: Number(rain[i] ?? 100), wind: Number(wind[i] ?? 100), temp: Number(temps[i] ?? 0) }))
    .filter(x => x.time.startsWith(day) && Number(x.time.slice(11,13)) >= 9 && Number(x.time.slice(11,13)) <= 20 && x.rain < 35 && x.wind < 30)
    .sort((a,b) => (a.rain + a.wind * 0.5) - (b.rain + b.wind * 0.5));
  if (!candidates.length) return "🌧️ Удобного сухого окна для долгой прогулки сегодня не видно.";
  const best = candidates[0];
  const hour = Number(best.time.slice(11,13));
  const end = Math.min(21, hour + 2);
  return "🕒 Лучшее окно для выхода: примерно " + String(hour).padStart(2,"0") + ":00–" + String(end).padStart(2,"0") + ":00 (осадки около " + Math.round(best.rain) + "%).";
}

function morningWeatherAdvice(args: { min: number; max: number; feels: number; rainChance: number; rainMm: number; wind: number; code: number }): string {
  const { min, max, feels, rainChance, rainMm, wind, code } = args;
  const wet = rainChance >= 40 || rainMm >= 0.5 || (code >= 51 && code <= 82);
  if (max <= 10 || feels <= 4) return "🧥 Холодно для долгой прогулки — лучше выбрать помещение или одеться очень тепло.";
  if (wet && max <= 15) return "☔ Прохладно и вероятны осадки — лучше запланировать помещение; если выходить, возьмите зонт и непромокаемую обувь.";
  if (rainChance >= 65 || rainMm >= 3 || (code >= 95 && code <= 99)) return "☔ Высок риск осадков — лучше выбрать помещение и взять зонт на случай выхода.";
  if (wind >= 35) return "💨 Ветрено — выбирайте защищённое от ветра место и тёплую одежду.";
  if (wet) return "🌂 Возможен дождь — возьмите зонт и предусмотрите вариант в помещении.";
  if (max <= 15 || feels <= 8) return "🧥 Для прогулки подойдёт тёплая одежда; лучше выбрать недолгий маршрут.";
  return "👟 Погода в целом подходит для прогулки, но ориентируйтесь на остальные условия.";
}

function escapeTelegramHtml(value: string): string {
  return value.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");
}

async function morningCityPlaces(city: string, day: string, indoorOnly = false): Promise<string[]> {
  try {
    const places = await loadKatyushaCatalog();
    const local = places.filter(p =>
      cityMatchesCatalog(String(p.city || ""), city) && !p.is_approx &&
      p.verification_status !== "unverified" && p.verification_status !== "rejected" && p.status !== "inactive"
    );
    if (!local.length) return [];
     const isIndoor = (p: KatyushaPlace) => !/колесо обозрения|ferris wheel|observation wheel|парк|набережн|бульвар|пляж|beach|waterfront|promenade/i.test(p.title+" "+String(p.category||"")) &&
       /restaurant|cafe|foodcourt|museum|theatre|cultural|cinema|bowling|billiard|gaming|entertainment|spa|bath|mall|shopping/i.test(p.category);
     const groups: { test: (p: KatyushaPlace) => boolean }[] = indoorOnly ? [
       { test: p => /museum|theatre|cultural|cinema/i.test(p.category) && isIndoor(p) },
       { test: p => /bowling|billiard|gaming|entertainment|spa|bath/i.test(p.category) && isIndoor(p) },
       { test: p => /restaurant|cafe|foodcourt/i.test(p.category) && isIndoor(p) },
       { test: p => /museum|theatre|cultural|cinema/i.test(p.category) && isIndoor(p) },
       { test: p => /bowling|billiard|gaming|entertainment|spa|bath|mall|shopping/i.test(p.category) && isIndoor(p) }
    ] : [
      { test: p => /park|garden|nature|embankment|square|zoo/i.test(p.category) },
      { test: p => /restaurant|cafe|foodcourt/i.test(p.category) },
      { test: p => /museum|attraction|historic|theatre|cultural|monument|viewpoint/i.test(p.category) },
      { test: p => /park|garden|nature|embankment|square|zoo/i.test(p.category) },
      { test: p => /restaurant|cafe|foodcourt/i.test(p.category) }
    ];
    const seed = Number(day.replace(/-/g, "")) || 1;
    const picked: KatyushaPlace[] = [];
    for (let i = 0; i < groups.length; i++) {
      const candidates = local.filter(p => groups[i].test(p) && !picked.some(x => x.id === p.id));
      if (!candidates.length) continue;
      candidates.sort((a,b) => a.title.localeCompare(b.title,"ru"));
      picked.push(candidates[(seed + i * 7) % candidates.length]);
    }
     return picked.map(p => {
       const query = encodeURIComponent([p.title,p.address].filter(Boolean).join(" "));
       const coords = encodeURIComponent(p.latitude + "," + p.longitude);
       const google = "https://www.google.com/maps/search/?api=1&query=" + coords;
       const twoGis = "https://2gis.az/baku/search/" + query;
       const yandex = "https://yandex.az/maps/?text=" + query;
       const meta = [p.address, p.city].filter(Boolean).join(", ");
       const links = '<a href="' + google + '">Google Maps</a> · <a href="' + twoGis + '">2ГИС</a> · <a href="' + yandex + '">Яндекс Карты</a>';
       return "• <b>" + escapeTelegramHtml(p.title) + "</b>" + (meta ? " — " + escapeTelegramHtml(meta) : "") + "\n" + links;
     });
  } catch (error) { console.warn("Morning city places unavailable", error); return []; }
}

async function telegramWebhookWatchdog(env: Env): Promise<void> {
  const now = Math.floor(Date.now() / 1000);
  const expectedUrl = env.WEBAPP_URL.replace(/\/$/, "") + "/tg";
  let status = "ok";
  let detail = "";
  try {
    const response = await fetch("https://api.telegram.org/bot" + env.BOT_TOKEN + "/getWebhookInfo");
    const payload: any = await response.json().catch(() => null);
    if (!response.ok || payload?.ok !== true || !payload?.result) {
      throw new Error(payload?.description || "Telegram getWebhookInfo failed with HTTP " + response.status);
    }
    const info = payload.result;
    if (String(info.url || "") !== expectedUrl) {
      const restored = await tgEnableInlineUpdates(env);
      if (!restored) throw new Error("Webhook URL was missing or incorrect and automatic restoration failed.");
      const verifyResponse = await fetch("https://api.telegram.org/bot" + env.BOT_TOKEN + "/getWebhookInfo");
      const verify: any = await verifyResponse.json().catch(() => null);
      if (!verifyResponse.ok || verify?.ok !== true || String(verify?.result?.url || "") !== expectedUrl) {
        throw new Error("Webhook restoration could not be verified.");
      }
      console.warn("Telegram webhook was automatically restored.");
    }
    const recentError = Number(info.last_error_date || 0) > now - 900;
    if (recentError) {
      status = "degraded";
      detail = "Telegram reported a recent webhook delivery error: " + String(info.last_error_message || "unknown error").slice(0, 300);
    }
    if (Number(info.pending_update_count || 0) > 100) {
      status = "degraded";
      detail = "Telegram has " + Number(info.pending_update_count) + " pending updates.";
    }
  } catch (error) {
    status = "error";
    detail = error instanceof Error ? error.message.slice(0, 400) : "Unknown webhook watchdog error";
    console.error("Telegram webhook watchdog failed", error);
  }

  const previous: any = await env.DB.prepare("SELECT value FROM worker_health_state WHERE key='telegram_webhook_status'").first();
  const previousStatus = String(previous?.value || "unknown");
  await env.DB.prepare("INSERT INTO worker_health_state(key,value,updated_at) VALUES('telegram_webhook_status',?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value,updated_at=excluded.updated_at")
    .bind(status, now).run();

  if (status !== "ok") {
    const alert: any = await env.DB.prepare("SELECT updated_at FROM worker_health_state WHERE key='telegram_webhook_alert'").first();
    if (now - Number(alert?.updated_at || 0) >= 1800) {
      const message = "⚠️ Katusha: проблема со связью Telegram.\n" + detail + "\nПроверка повторяется автоматически.";
      for (const rawId of (env.ADMIN_TG_IDS || "").split(",")) {
        const adminId = Number(rawId.trim());
        if (Number.isSafeInteger(adminId) && adminId > 0) await tgSend(env, adminId, message);
      }
      await env.DB.prepare("INSERT INTO worker_health_state(key,value,updated_at) VALUES('telegram_webhook_alert','sent',?) ON CONFLICT(key) DO UPDATE SET value=excluded.value,updated_at=excluded.updated_at").bind(now).run();
    }
  } else if (previousStatus !== "ok" && previousStatus !== "unknown") {
    for (const rawId of (env.ADMIN_TG_IDS || "").split(",")) {
      const adminId = Number(rawId.trim());
      if (Number.isSafeInteger(adminId) && adminId > 0) await tgSend(env, adminId, "✅ Katusha: связь с Telegram восстановлена. Webhook снова работает.");
    }
  }
}

async function morningGroupDigest(env: Env) {
  await env.DB.prepare(`CREATE TABLE IF NOT EXISTS group_morning_digest_state (
    chat_id TEXT NOT NULL, day TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'pending',
    locked_until INTEGER NOT NULL DEFAULT 0, sent_at TEXT, PRIMARY KEY(chat_id,day)
  )`).run();
  const now = new Date();
  const parts = new Intl.DateTimeFormat("en-GB",{timeZone:"Asia/Baku",year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit",hourCycle:"h23"}).formatToParts(now);
  const part=(type:string)=>parts.find(x=>x.type===type)?.value||"00";
  const day=part("year")+"-"+part("month")+"-"+part("day");
  const hour=Number(part("hour")), minute=Number(part("minute"));
  if(hour!==8 || minute>10) return;
  const chats:any[]=(await env.DB.prepare(`SELECT cc.chat_id,cc.pair_id,p.city,p.lat,p.lon,p.start_date
    FROM couple_chats cc JOIN pairs p ON p.id=cc.pair_id`).all()).results;
  const weekdayNames=["воскресенье","понедельник","вторник","среда","четверг","пятница","суббота"];
  const dateObj=new Date(day+"T12:00:00+04:00");
  const weekday=weekdayNames[dateObj.getDay()];
  const tomorrow=new Date(dateObj.getTime()+86400000).toISOString().slice(0,10);
  const dateLabel=new Intl.DateTimeFormat("ru-RU",{timeZone:"Asia/Baku",day:"numeric",month:"long",year:"numeric"}).format(dateObj);
  for(const chat of chats){
    const chatId=String(chat.chat_id), pairId=Number(chat.pair_id), lease= Math.floor(Date.now()/1000)+180;
    const claim=await env.DB.prepare(`INSERT INTO group_morning_digest_state(chat_id,day,status,locked_until)
      VALUES(?,?,'pending',?) ON CONFLICT(chat_id,day) DO UPDATE SET locked_until=excluded.locked_until
      WHERE group_morning_digest_state.status!='sent' AND group_morning_digest_state.locked_until<?`)
      .bind(chatId,day,lease,Math.floor(Date.now()/1000)).run();
    if(!claim.meta.changes) continue;
    try {
      const sections:string[]=[];
      let indoorForToday = false;
      sections.push("☀️ ДОБРОЕ УТРО!\n"+weekday[0].toUpperCase()+weekday.slice(1)+", "+dateLabel+"\n📍 "+String(chat.city||"Город не указан"));
      try {
        const dayStatus = await status(env,pairId,String(chat.start_date || "2026-12-09"),[dnum(day)]);
        const value = dayStatus[0]?.status;
        if (value === "work") sections.push("💼 ВАШ ГРАФИК\nСегодня рабочий день — подберу идеи на вечер без долгих поездок.");
        else if (value === "rest") sections.push("🎉 ВАШ ГРАФИК\nСегодня выходной — можно запланировать больше времени вместе.");
      } catch (error) { console.warn("Morning couple schedule unavailable",error); }
      if(chat.lat!=null&&chat.lon!=null){
        try{
          const w=await weather(Number(chat.lat),Number(chat.lon)), d=w.daily, index=(d.time||[]).indexOf(day);
          if(index>=0){
            const current=w.current||{};
            const min = Number(d.temperature_2m_min[index]), max = Number(d.temperature_2m_max[index]);
            const feels = Number(current.apparent_temperature ?? current.temperature_2m);
            const rainChance = Number(d.precipitation_probability_max?.[index] ?? 0);
            const rainMm = Number(d.precipitation_sum?.[index] ?? 0);
            const wind = Number(d.wind_speed_10m_max?.[index] ?? 0);
            const advice = morningWeatherAdvice({ min, max, feels, rainChance, rainMm, wind, code: Number(d.weather_code[index]) });
            indoorForToday = max <= 10 || feels <= 4 || rainChance >= 40 || rainMm >= 0.5 || wind >= 30;
             const windowAdvice = max <= 10 || feels <= 4 || wind >= 30 ? "🕒 Комфортного окна для прогулки сегодня нет — лучше выбрать помещение." : morningBestWeatherWindow(w.hourly,day);
             sections.push("🌤️ ПОГОДА\nСейчас: "+weatherDescription(Number(current.weather_code))+", "+Math.round(Number(current.temperature_2m))+"°C (ощущается как "+Math.round(feels)+"°C).\nДнём: "+weatherDescription(Number(d.weather_code[index]))+", "+Math.round(min)+"…"+Math.round(max)+"°C. Осадки: "+rainChance+"% (до "+rainMm+" мм). Ветер до "+Math.round(wind)+" км/ч.\n"+advice+"\n"+windowAdvice);
          } else sections.push("🌤️ ПОГОДА\nПрогноз на сегодня пока недоступен.");
        }catch{sections.push("🌤️ ПОГОДА\nНе удалось получить прогноз сегодня.");}
      } else sections.push("🌤️ ПОГОДА\nВ общем пространстве пока не указаны координаты города.");
      // National public holidays for the pair's country (Azerbaijan for the current project location).
      try{
        const year=Number(day.slice(0,4));
        const r=await fetch("https://date.nager.at/api/v3/PublicHolidays/"+year+"/AZ",{headers:{Accept:"application/json"},signal:AbortSignal.timeout(6500)});
        if(r.ok){
          const rows:any[]=await r.json() as any[];
          const todayRows=rows.filter(x=>x.date===day), tomorrowRows=rows.filter(x=>x.date===tomorrow);
          if(todayRows.length) sections.push("🇦🇿 ПРАЗДНИКИ В АЗЕРБАЙДЖАНЕ — СЕГОДНЯ\n"+todayRows.map(x=>"• "+String(x.localName||x.name)).join("\n"));
          if(tomorrowRows.length) sections.push("🇦🇿 ПРАЗДНИКИ В АЗЕРБАЙДЖАНЕ — ЗАВТРА\n"+tomorrowRows.map(x=>"• "+String(x.localName||x.name)).join("\n"));
        }
      }catch(error){console.warn("Azerbaijan holiday feed unavailable",error);}
      const globalDays:Record<string,string> = {
        "01-01":"🎆 Новый год — международный календарный праздник",
        "02-14":"💝 День святого Валентина",
        "03-08":"🌷 Международный женский день",
        "03-20":"🌍 Международный день счастья (рядом с датой весеннего равноденствия)",
        "04-22":"🌱 Международный день Матери-Земли",
        "05-01":"🧰 Международный день труда",
        "06-05":"🌿 Всемирный день окружающей среды",
        "06-21":"☀️ Международный день йоги",
        "09-21":"🕊️ Международный день мира",
        "10-31":"🎃 Хэллоуин — популярная международная культурная дата",
        "11-20":"🧒 Всемирный день ребёнка",
        "12-03":"♿ Международный день людей с инвалидностью",
        "12-10":"⚖️ День прав человека",
        "12-25":"🎄 Рождество Христово (отмечается многими христианскими общинами)",
        "12-31":"✨ Канун Нового года"
      };
      const globalHoliday=globalDays[day.slice(5)], globalTomorrow=globalDays[tomorrow.slice(5)];
      if(globalHoliday) sections.push("🌍 МЕЖДУНАРОДНЫЕ ДАТЫ — СЕГОДНЯ\n"+globalHoliday);
      if(globalTomorrow) sections.push("🌍 МЕЖДУНАРОДНЫЕ ДАТЫ — ЗАВТРА\n"+globalTomorrow);
      const events:any[]=(await env.DB.prepare("SELECT title,event_date,repeat_yearly FROM important_dates WHERE pair_id=? ORDER BY event_date").bind(pairId).all()).results;
      const own:string[]=[];
      for(const event of events){
        const original=String(event.event_date||"");
        const occurs=Number(event.repeat_yearly)===1 ? original.slice(5)===day.slice(5) : original===day;
        if(occurs) own.push("🎉 Сегодня: "+escapeTelegramHtml(String(event.title)));
        const tomorrowOccurs=Number(event.repeat_yearly)===1 ? original.slice(5)===tomorrow.slice(5) : original===tomorrow;
        if(tomorrowOccurs) own.push("⏰ Завтра: "+escapeTelegramHtml(String(event.title)));
      }
      if(own.length) sections.push("❤️ ВАШИ СОБЫТИЯ\n"+[...new Set(own)].join("\n"));
      const cityKey = String(chat.city || "").toLocaleLowerCase("ru").replace(/ё/g,"е").trim();
      const eventLinks = [
        { label: "Event.Gun — афиша мероприятий", url: "https://event.gun.az/en" },
        { label: "iTicket — билеты и расписание", url: "https://iticket.az/en" }
      ];
      if (/баку|baku/.test(cityKey)) eventLinks[0] = { label: "Афиша Баку — события по датам", url: "https://event.gun.az/en/baki" };
      let eventRows: any[] = [];
      try { eventRows = await loadCityEvents(String(chat.city || ""),day,tomorrow); }
      catch (error) { console.warn("Morning event list unavailable",error); }
      const actualEvents = eventRows.slice(0,4);
      if (actualEvents.length) {
        sections.push("🎟️ СОБЫТИЯ БЛИЖАЙШИХ ДНЕЙ\\n" + actualEvents.map(event => {
          const date = new Intl.DateTimeFormat("ru-RU",{day:"numeric",month:"long"}).format(new Date(String(event.date)+"T12:00:00+04:00"));
          const venue = event.venue ? " · " + escapeTelegramHtml(String(event.venue).slice(0,90)) : "";
          return "• <a href=\"" + escapeTelegramHtml(String(event.url)) + "\">" + escapeTelegramHtml(String(event.title)) + "</a> — " + date + venue;
        }).join("\\n") + "\\nПроверьте время и наличие билетов на странице организатора.");
      } else {
        sections.push("🎟️ АФИША СОБЫТИЙ\\n" + eventLinks.map(x => "• <a href=\"" + escapeTelegramHtml(x.url) + "\">" + escapeTelegramHtml(x.label) + "</a>").join("\\n") + "\\nКонкретные мероприятия на ближайшие дни пока не удалось подтвердить.");
      }
      const cityPlaces = await morningCityPlaces(String(chat.city || ""), day, indoorForToday);
      if (cityPlaces.length) sections.push("📍 ИДЕИ ДЛЯ ВАС СЕГОДНЯ\\n" + (indoorForToday ? "Из-за погоды выбрал варианты в помещении:" : "Подобрал реальные места из каталога «Прогулки с Катюшей»:") + "\\n" + cityPlaces.join("\\n"));

      sections.push("💛 Пусть день будет хорошим! Если планируете прогулку — загляните в меню /menu.");
      const sent=await tgChatSend(env,Number(chat.chat_id),sections.join("\n\n"),undefined,"HTML");
      if(sent) await env.DB.prepare("UPDATE group_morning_digest_state SET status='sent',sent_at=CURRENT_TIMESTAMP,locked_until=0 WHERE chat_id=? AND day=?").bind(chatId,day).run();
      else await env.DB.prepare("DELETE FROM group_morning_digest_state WHERE chat_id=? AND day=?").bind(chatId,day).run();
    }catch(error){
      console.error("Group morning digest failed",chatId,error);
      await env.DB.prepare("DELETE FROM group_morning_digest_state WHERE chat_id=? AND day=?").bind(chatId,day).run();
    }
  }
}

export default {
  async fetch(req: Request, env: Env): Promise<Response> {
    const url = new URL(req.url);
    try {
      if (url.pathname === "/healthz" && req.method === "GET") {
        try {
          await env.DB.prepare("SELECT 1 AS ok").first();
          const ready = Boolean(env.BOT_TOKEN && env.WEBHOOK_SECRET && env.WEBAPP_URL);
          return json({ status: ready ? "ok" : "degraded", service: "nashi-vyhodnye", database: "ok", telegram_configured: ready, timestamp: new Date().toISOString() }, ready ? 200 : 503);
        } catch (error) {
          console.error("Health check failed", error);
          return json({ status: "error", service: "nashi-vyhodnye", database: "error", timestamp: new Date().toISOString() }, 503);
        }
      }
      if (url.pathname === "/avatar.webp" && req.method === "GET") return new Response(AVATAR_BYTES, { headers: { "Content-Type": "image/webp", "Cache-Control": "public, max-age=86400" } });
      if (url.pathname === "/tg" && req.method === "POST") return await webhook(req, env);
      if (url.pathname.startsWith("/memory-media/") && req.method === "GET") return await serveMemoryMedia(env, url.pathname.slice("/memory-media/".length));
      if (url.pathname.startsWith("/api/")) return await api(req, env, url.pathname.slice(4));
    } catch (e) {
      if (e instanceof HttpErr) return json({ detail: e.message }, e.status);
      console.error(e); return json({ detail: "Внутренняя ошибка сервера" }, 500);
    }
    const file = url.pathname === "/" || url.pathname === "/index.html" ? "html" : url.pathname === "/theme.css" ? "css" : url.pathname === "/app.js" ? "js" : url.pathname === "/wishmap.html" ? "wishmap" : null;
    if (file) {
      let content = v5Files[file];
      if (file === "html") {
        content = content.replace('<span class="brand-icon">н</span><span>наши<br>выходные</span>', '<img class="brand-avatar" src="/avatar.webp" alt="Наши выходные">');
        content = content.replace("</head>", '<link rel="icon" type="image/webp" href="/avatar.webp"><link rel="apple-touch-icon" href="/avatar.webp"><style>.brand-avatar{display:block;width:42px;height:42px;flex:0 0 42px;object-fit:cover;border-radius:50%;box-shadow:0 2px 10px rgba(38,55,47,.12)}@media(max-width:650px){.brand-avatar{width:38px;height:38px;flex-basis:38px}}</style></head>');
      }
      return new Response(content, { headers: { "Content-Type": file === "html" || file === "wishmap" ? "text/html; charset=utf-8" : file === "css" ? "text/css; charset=utf-8" : "application/javascript; charset=utf-8", "Cache-Control": "no-cache" } });
    }
    return env.ASSETS.fetch(req);
  },
  async scheduled(_e: ScheduledController, env: Env, ctx: ExecutionContext) {
    ctx.waitUntil((async()=> {
      try { await applyScheduledPairLocations(env); } catch (error) { console.error("Scheduled pair location update failed",error); }
      // Isolate reminder pipelines: a transient failure in one must not suppress the others.
      try { await dueNotes(env); } catch (error) { console.error("Due task reminders failed",error); }
      try { await importantDateReminders(env); } catch (error) { console.error("Important date reminders failed",error); }
      const parts = new Intl.DateTimeFormat("en-GB",{timeZone:"Asia/Baku",hour:"2-digit",minute:"2-digit",hourCycle:"h23"}).formatToParts(new Date());
      const hour = parts.find(x=>x.type==="hour")?.value, minute = parts.find(x=>x.type==="minute")?.value;
      // Verify Telegram's webhook every five minutes and restore it if it disappears.
      if (Number(minute) % 5 === 0) {
        try { await telegramWebhookWatchdog(env); } catch (error) { console.error("Telegram webhook watchdog failed", error); }
      }
      // Retry the daily reminder window for ten minutes; delivery state prevents duplicate sends.
      if (hour === "08" && Number(minute) >= 0 && Number(minute) <= 10) {
        try { await morningGroupDigest(env); } catch (error) { console.error("Group morning digest failed",error); }
      }
      if (hour === "09" && Number(minute) >= 0 && Number(minute) <= 10) {
        try { await reminders(env); } catch (error) { console.error("Daily reminders failed",error); }
      }
      if (Number(parts.find(x=>x.type==="day")?.value||"0") === 1 && hour === "10" && Number(minute) >= 0 && Number(minute) <= 10) {
        try { await monthlyCoupleRecap(env); } catch (error) { console.error("Monthly couple recap failed", error); }
      }
      const localParts = new Intl.DateTimeFormat("en-GB",{timeZone:"Asia/Baku",year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit",hourCycle:"h23"}).formatToParts(new Date());
      const localHour=localParts.find(x=>x.type==="hour")?.value;
      const localMinute=Number(localParts.find(x=>x.type==="minute")?.value||"0");
      const localDate=localParts.find(x=>x.type==="year")?.value+"-"+localParts.find(x=>x.type==="month")?.value+"-"+localParts.find(x=>x.type==="day")?.value;
      if (new Date(localDate+"T12:00:00+04:00").getDay() === 6 && localHour === "11" && localMinute >= 0 && localMinute <= 10) {
        try { await weeklyWishNudge(env); } catch (error) { console.error("Weekly wish nudge failed",error); }
      }
      if (hour === "20" && Number(minute) >= 0 && Number(minute) <= 10) {
        try { await eveningMemoryNudge(env); } catch (error) { console.error("Evening memory nudge failed",error); }
      }
    })());
  },
};
