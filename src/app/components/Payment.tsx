import { PaymentSummary, type Receipt } from "./PaymentSummary";
import { SheetClose } from "./ui/sheet";
import { useEffect, useState } from "react";
import { Link, useOutletContext } from "react-router";
import type { CartState } from "./Cart";

const gateway = import.meta.env.VITE_PAYMENT_GATEWAY;
const api = import.meta.env.DEV ? "/demo-api" :
  window.location.origin === "https://mfsoo-faas.ru" &&
  /^https:\/\/[a-z0-9.-]+\.apigw\.yandexcloud\.net$/.test(gateway) ? gateway : null;
export const paymentEnabled = Boolean(api);
const storageKey = import.meta.env.DEV ? "faas.demo.order" : "faas.order";
const button = "block w-full cursor-pointer rounded-xl bg-blue-600 px-4 py-3 text-center font-semibold text-white hover:bg-blue-700 disabled:opacity-60";

type Order = {
  order: string;
  access: string;
  url: string;
  items: { id: string; quantity: number }[];
  settled?: boolean;
};

function currentOrder(): Order | null {
  try {
    return JSON.parse(sessionStorage.getItem(storageKey) || "null");
  } catch {
    return null;
  }
}

async function request(path: string, body: unknown) {
  if (!api) throw new Error("Payment unavailable");
  const response = await fetch(api + "/" + path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(30000),
  });
  if (!response.ok) throw new Error(String(response.status));
  return response.json();
}

export function Payment({ cart }: { cart: CartState }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const previous = currentOrder();

  async function pay() {
    setBusy(true);
    setError("");
    try {
      const items = cart.items.map(({ id }) => ({ id, quantity: cart.counts[id] }));
      if (items.some(item => item.quantity > 99)) {
        setError("В заказе можно выбрать до 99 единиц каждой услуги.");
        return;
      }
      const result = await request("orders", { items, amount: cart.total * 100 });
      sessionStorage.setItem(storageKey, JSON.stringify({ ...result, items }));
      window.location.assign(result.url);
    } catch (e) {
      setError(e instanceof Error && e.message === "409"
        ? "Цены изменились. Обновите каталог."
        : "Не удалось открыть форму Т-Банка. Попробуйте ещё раз.");
    } finally {
      setBusy(false);
    }
  }

  return <>
    <button className={button} disabled={busy} onClick={pay}>
      {busy ? "Создаём заказ…" : "Оплата"}
    </button>
    {import.meta.env.DEV && <p className="text-sm text-slate-600">Тестовый платёж. Используйте только тестовую карту.</p>}
    {previous && !previous.settled && (
      <SheetClose asChild>
        <Link to="/payment/result" className="block text-sm text-blue-700">Проверить предыдущий платёж</Link>
      </SheetClose>
    )}
    {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
  </>;
}

export function PaymentResult() {
  const { change } = useOutletContext<CartState>();
  const [order] = useState(currentOrder);
  const [receipt, setReceipt] = useState<Receipt>();
  const [attempt, retry] = useState(0);
  const [state, setState] = useState(order ? "checking" : "missing");

  useEffect(() => {
    if (!order) return;
    let stopped = false;
    let timer: number;
    async function check(remaining: number) {
      if (!order) return;
      try {
        const result = await request("status", { order: order.order, access: order.access });
        if (stopped) return;
        if (result.state === "pending" && remaining > 0) {
          timer = window.setTimeout(() => check(remaining - 1), 3000);
          return;
        }
        if (result.state === "paid") {
          if (result.receipt?.order !== order.order) throw new Error("Order mismatch");
          setReceipt(result.receipt);
        }
        if (result.state === "paid" && !order.settled) {
          sessionStorage.setItem(storageKey, JSON.stringify({ ...order, settled: true }));
          for (const item of result.receipt.items) change(item.id, -item.quantity);
        }
        setState(result.state);
      } catch {
        if (!stopped) setState("error");
      }
    }
    setState("checking");
    check(4);
    return () => { stopped = true; window.clearTimeout(timer); };
  }, [order, attempt]);

  if (state === "paid" && receipt) return <PaymentSummary receipt={receipt} />;

  const messages: Record<string, string> = {
    checking: "Проверяем платёж…",
    paid: "Оплата прошла успешно",
    pending: "Банк пока не подтвердил оплату",
    failed: "Оплата не прошла. Корзина сохранена.",
    error: "Не удалось проверить оплату",
    missing: "В этой вкладке нет заказа",
  };
  return (
    <section className="mx-auto max-w-md space-y-6 px-5 py-20 text-center">
      <p className="font-bold text-blue-700">Оплата</p>
      <h1 aria-live="polite" className="text-2xl font-bold">{messages[state]}</h1>
      {order && <p className="break-all text-sm text-slate-500">Заказ № {order.order}</p>}
      {["pending", "error"].includes(state) &&
        <button className={button} onClick={() => retry(n => n + 1)}>Проверить ещё раз</button>}
      {state === "pending" && order && <a className="block text-blue-700" href={order.url}>Вернуться к оплате</a>}
      <Link className="block text-blue-700" to="/shop">В каталог</Link>
    </section>
  );
}
