import type { DatedPrice } from "@/data/mock/location";

export function formatDemoPrice(price: DatedPrice) {
  return new Intl.NumberFormat("es-UY", {
    style: "currency",
    currency: price.currency,
    maximumFractionDigits: 0,
  }).format(price.amount);
}

export function formatDemoDate(date: string) {
  return new Intl.DateTimeFormat("es-UY", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${date}T00:00:00Z`));
}
