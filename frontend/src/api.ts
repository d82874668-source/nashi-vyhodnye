const tg = (window as any).Telegram?.WebApp;
export const devUser = localStorage.getItem("dev") || (localStorage.setItem("dev", String(1 + Math.floor(Math.random()*1e6))), localStorage.getItem("dev")!);
export async function api<T = any>(path: string, method = "GET", body?: unknown): Promise<T> {
  const r = await fetch("/api" + path, { method, headers: { "Content-Type": "application/json", "X-Init-Data": tg?.initData || "", "X-Dev-User": devUser },
    body: body ? JSON.stringify(body) : undefined });
  if (!r.ok) { const e = await r.json().catch(() => ({})); throw new Error(e.detail || "Ошибка сервера"); }
  return r.json();
}

export const localISO = () => { const d = new Date(); return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10); };
