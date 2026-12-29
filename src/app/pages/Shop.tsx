import { useOutletContext } from "react-router";
import { Quantity, rubles, type CartState } from "../components/Cart";
import products from "../products.json";

const sections = [...new Set(products.map(product => product.category))].map(category => ({
  category,
  items: products.filter(product => product.category === category),
}));

export function Shop() {
  const cart = useOutletContext<CartState>();
  return (
    <div className="bg-slate-50 text-slate-950">
      <div className="mx-auto max-w-6xl px-4 py-9 sm:px-6 lg:px-8 lg:py-14">
        <p className="mb-3 text-xs font-bold tracking-[0.18em] text-blue-700 uppercase">SN Competitions</p>
        <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">Взносы и услуги</h1>
        <nav aria-label="Категории взносов" className="mt-6 flex flex-wrap gap-x-6 gap-y-3">
          {sections.map(({ category }, i) => (
            <a key={category} href={`#category-${i}`}
              className="border-b border-blue-200 pb-1 text-sm font-medium text-blue-700 hover:border-blue-700 sm:text-base">
              {category}
            </a>
          ))}
        </nav>
        {sections.map(({ category, items }, i) => (
          <section key={category} id={`category-${i}`} className="mt-10 scroll-mt-28 sm:mt-12">
            <h2 className="mb-4 flex items-center gap-3 text-xl font-bold tracking-tight sm:text-2xl">
              {category}
              <span className="rounded-full bg-blue-100 px-2.5 py-1 text-xs font-semibold text-blue-800">{items.length}</span>
            </h2>
            <div className="grid gap-3 sm:gap-4 md:grid-cols-2">
              {items.map(p => (
                <article key={p.id} className={`flex flex-col rounded-2xl border bg-white p-5 transition-colors sm:p-6 ${
                  cart.counts[p.id] ? "border-blue-400" : "border-slate-200 hover:border-blue-200"
                }`}>
                  <h3 className="text-lg leading-snug font-semibold tracking-tight sm:text-xl">{p.title}</h3>
                  <p className="mt-1.5 mb-6 text-sm leading-relaxed text-slate-600">{p.description}</p>
                  <div className="mt-auto flex flex-wrap items-center justify-between gap-2">
                    <strong className="text-xl tracking-tight tabular-nums sm:text-2xl">{rubles(p.price)}</strong>
                    {cart.counts[p.id] ? <Quantity product={p} cart={cart} /> : (
                      <button onClick={() => cart.change(p.id, 1)} aria-label={`В корзину — ${p.title}`}
                        className="h-10 min-w-28 cursor-pointer rounded-xl bg-blue-600 px-4 text-sm font-semibold text-white transition-colors hover:bg-blue-700">
                        В корзину
                      </button>
                    )}
                  </div>
                </article>
              ))}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
