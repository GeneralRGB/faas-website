import { Payment, paymentEnabled } from "./Payment";
import { useEffect, useState } from "react";
import { Link } from "react-router";
import { Minus, Plus, ShoppingCart, Trash2 } from "lucide-react";
import { Sheet, SheetClose, SheetContent, SheetTitle, SheetTrigger } from "./ui/sheet";
import products from "../products.json";

type Product = typeof products[number];
type Counts = Record<string, number>;
const key = "faas.cart.v1";
export const rubles = (value: number) => value.toLocaleString("ru-RU") + " ₽";

function readCounts(): Counts {
  const counts: Counts = {};
  try {
    const saved = JSON.parse(localStorage.getItem(key) || "{}");
    for (const { id } of products) {
      const n = saved?.[id];
      if (Number.isSafeInteger(n) && n > 0) counts[id] = n;
    }
  } catch {
    // Storage can be unavailable in private browsing.
  }
  return counts;
}

export function useCart() {
  const [counts, setCounts] = useState(readCounts);
  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(counts));
    } catch {
      // Keep the cart usable in memory.
    }
  }, [counts]);

  function change(id: string, delta: number) {
    setCounts(previous => ({
      ...previous,
      [id]: Math.max(0, (previous[id] || 0) + delta),
    }));
  }

  const items = products.filter(p => counts[p.id]);
  const count = items.reduce((sum, p) => sum + counts[p.id], 0);
  const total = items.reduce((sum, p) => sum + counts[p.id] * p.price, 0);
  return { counts, change, items, count, total };
}

export type CartState = ReturnType<typeof useCart>;

export function Quantity({ product, cart }: { product: Product; cart: CartState }) {
  const { id, title } = product;
  const n = cart.counts[id];
  const style = "grid size-10 cursor-pointer place-items-center rounded-xl hover:bg-blue-100";
  return (
    <div className="flex items-center rounded-xl bg-blue-50 font-semibold text-blue-700">
      <button className={style} aria-label={`${n === 1 ? "Удалить" : "Уменьшить количество"} — ${title}`}
        onClick={() => cart.change(id, -1)}>
        {n === 1 ? <Trash2 size={17} /> : <Minus size={18} />}
      </button>
      <output className="min-w-7 text-center">{n}</output>
      <button className={style} aria-label={`Увеличить количество — ${title}`}
        onClick={() => cart.change(id, 1)}><Plus size={18} /></button>
    </div>
  );
}

export function Cart({ cart, onOpen }: { cart: CartState; onOpen: () => void }) {
  const { items, counts, count, total } = cart;
  return (
    <Sheet onOpenChange={open => open && onOpen()}>
      <SheetTrigger aria-label={`Корзина, товаров — ${count}`}
        className="relative flex cursor-pointer items-center gap-2 rounded-xl bg-blue-600 p-3 font-medium text-white hover:bg-blue-700">
        <ShoppingCart size={20} />
        <span className="hidden text-sm sm:inline">{count ? rubles(total) : "Корзина"}</span>
        {count > 0 && <span className="absolute -right-2 -top-2 min-w-5 rounded-full bg-slate-900 px-1 text-xs leading-5 ring-2 ring-white">{count}</span>}
      </SheetTrigger>
      <SheetContent aria-describedby={undefined} className="w-full gap-0 sm:max-w-md">
        <SheetTitle className="border-b p-5 text-2xl">Корзина</SheetTitle>
        {count === 0 ? (
          <div className="m-auto flex flex-col items-center gap-5">
            <ShoppingCart className="text-blue-600" size={44} />
            <p>В корзине пока пусто</p>
            <SheetClose asChild>
              <Link to="/shop" className="rounded-xl bg-blue-600 px-5 py-3 text-white">Выбрать взносы</Link>
            </SheetClose>
          </div>
        ) : (
          <>
            <ul className="flex-1 divide-y overflow-y-auto px-5">
              {items.map(p => (
                <li key={p.id} className="py-5">
                  <div className="flex items-center gap-3">
                    <div className="min-w-0">
                      <h3 className="text-lg leading-snug font-semibold tracking-tight">{p.title}</h3>
                      <p className="mt-1 text-sm text-slate-600">{p.description}</p>
                      {counts[p.id] > 1 && <p className="mt-2 text-sm text-slate-500">{rubles(p.price)} за шт.</p>}
                    </div>
                    {counts[p.id] > 1 && (
                      <button className="ml-auto cursor-pointer p-2 text-slate-500 hover:text-red-600"
                        aria-label={`Удалить — ${p.title}`} onClick={() => cart.change(p.id, -counts[p.id])}>
                        <Trash2 size={18} />
                      </button>
                    )}
                  </div>
                  <div className="mt-4 flex items-center justify-between">
                    <Quantity cart={cart} product={p} />
                    <strong className="text-lg tabular-nums">{rubles(p.price * counts[p.id])}</strong>
                  </div>
                </li>
              ))}
            </ul>
            <div className="space-y-3 border-t p-5 text-center">
              <div aria-live="polite" className="flex justify-between text-xl font-bold">
                <span>Итого</span><span>{rubles(total)}</span>
              </div>
              {paymentEnabled ? <Payment cart={cart} /> : <>
              <button disabled className="w-full rounded-xl bg-slate-200 py-3 font-semibold text-slate-600">Оплатить</button>
              <p className="text-sm text-slate-600">Онлайн-оплата пока недоступна.</p>
              </>}
              <SheetClose asChild>
                <Link to="/shop" className="block py-2 font-medium text-blue-700">Продолжить выбор</Link>
              </SheetClose>
            </div>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}
