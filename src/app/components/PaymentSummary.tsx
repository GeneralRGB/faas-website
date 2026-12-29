import { Link } from "react-router";
import { CircleCheck, Download } from "lucide-react";

export type Receipt = {
  order: string;
  paymentId: string;
  created: number;
  amount: number;
  items: { id: string; title: string; unitAmount?: number; quantity: number }[];
};

const email = "sn.team2022@gmail.com";
const money = (amount: number) => (amount / 100).toLocaleString("ru-RU") + " ₽";
const date = (r: Receipt) => new Date(r.created * 1000).toLocaleString("ru-RU", {
  timeZone: "Europe/Moscow", dateStyle: "short", timeStyle: "short",
}) + " МСК";
const subtotal = (item: Receipt["items"][number]) =>
  item.unitAmount == null ? "—" : money(item.unitAmount * item.quantity);

function download(r: Receipt) {
  const canvas = document.createElement("canvas");
  canvas.width = 1800;
  canvas.height = (350 + 76 * r.items.length) * 2;
  const ctx = canvas.getContext("2d")!;
  ctx.scale(2, 2);
  ctx.fillStyle = "white";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  function text(value: string, x: number, y: number, size = 22, bold = false,
                align: CanvasTextAlign = "left", color = "#0f172a") {
    ctx.fillStyle = color;
    ctx.font = (bold ? "bold " : "") + size + "px Arial";
    ctx.textAlign = align;
    ctx.fillText(value, x, y);
  }
  text("FAAS  /  SN Competitions", 40, 50, 23, true, "left", "#1d4ed8");
  text(import.meta.env.DEV ? "Тестовый режим" : "Оплата", 860, 50, 22, true, "right");
  text("Оплата прошла успешно", 40, 103, 34, true, "left", "#047857");
  text("Код платежа: " + r.paymentId, 40, 151);
  text("Заказ создан " + date(r), 860, 151, 20, false, "right");
  text("Заказ № " + r.order, 40, 187, 20);
  text("Услуга", 40, 240, 20, true);
  text("Кол-во", 630, 240, 20, true, "center");
  text("Сумма", 860, 240, 20, true, "right");
  let y = 260;
  for (const item of r.items) {
    ctx.fillStyle = "#e2e8f0";
    ctx.fillRect(40, y, 820, 1);
    text(item.title, 40, y + 32, 22, true);
    if (item.unitAmount != null) text(money(item.unitAmount) + " за шт.", 40, y + 59, 18, false, "left", "#475569");
    text(String(item.quantity), 630, y + 44, 22, false, "center");
    text(subtotal(item), 860, y + 44, 22, true, "right");
    y += 76;
  }
  text("Итого оплачено", 40, y + 52, 26, true);
  text(money(r.amount), 860, y + 52, 30, true, "right");
  const link = document.createElement("a");
  link.download = `FAAS-${import.meta.env.DEV ? "DEMO-" : ""}${r.paymentId}.png`;
  link.href = canvas.toDataURL("image/png");
  link.click();
}

export function PaymentSummary({ receipt: r }: { receipt: Receipt }) {
  return (
    <div className="bg-slate-50 px-3 py-6 sm:py-12">
      <section className="mx-auto max-w-2xl rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-8">
        <div className="flex flex-wrap justify-between gap-2 text-xs font-bold tracking-wide text-blue-700">
          <span>FAAS · SN Competitions</span><span>{import.meta.env.DEV ? "Тестовый режим" : "Оплата"}</span>
        </div>
        <h1 className="my-4 flex items-center gap-2 text-xl font-bold leading-tight text-emerald-700 sm:text-2xl">
          <CircleCheck className="shrink-0" />Оплата прошла успешно
        </h1>
        <p className="font-semibold">Код платежа Т-Банка · {r.paymentId}</p>
        <p className="mt-1 break-all text-xs leading-5 text-slate-600">Заказ № {r.order}</p>
        <p className="text-xs text-slate-600">Заказ создан {date(r)}</p>
        <table className="mt-5 w-full text-left text-sm tabular-nums">
          <thead className="text-xs text-slate-500">
            <tr><th className="pb-2">Услуга</th><th className="whitespace-nowrap px-2 pb-2 text-center">Кол-во</th><th className="pb-2 text-right">Сумма</th></tr>
          </thead>
          <tbody>
            {r.items.map(item => (
              <tr className="border-t border-slate-200" key={item.id}>
                <th scope="row" className="py-3 font-medium [overflow-wrap:anywhere]">{item.title}
                  {item.unitAmount != null && <span className="block text-xs font-normal text-slate-500">{money(item.unitAmount)} за шт.</span>}
                </th>
                <td className="text-center">{item.quantity}</td>
                <td className="whitespace-nowrap text-right font-semibold">{subtotal(item)}</td>
              </tr>
            ))}
          </tbody>
          <tfoot className="border-t border-slate-300 text-base font-bold">
            <tr><th colSpan={2} className="pt-3">Итого оплачено</th><td className="whitespace-nowrap pt-3 text-right">{money(r.amount)}</td></tr>
          </tfoot>
        </table>
        <div className="mt-6 rounded-xl bg-blue-50 p-4 text-sm leading-6">
          <h2 className="font-bold">Что отправить организаторам</h2>
          <p>После оплаты отправьте банковский чек и скриншот этой страницы на <a className="font-semibold text-blue-700 underline" href={`mailto:${email}`}>{email}</a>. Вместо скриншота можно приложить изображение заказа.</p>
        </div>
        <button className="mt-4 flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-blue-600 px-2 py-3 text-sm font-semibold text-white hover:bg-blue-700" onClick={() => download(r)}>
          <Download size={18} /> Скачать заказ в PNG
        </button>
      </section>
      <Link className="mt-5 block text-center text-blue-700" to="/shop">В каталог</Link>
    </div>
  );
}
