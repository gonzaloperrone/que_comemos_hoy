"use client";

import { useMemo, useState } from "react";
import { MarketCard } from "@/components/features/markets/MarketCard";
import { RestaurantCard } from "@/components/features/restaurants/RestaurantCard";
import { demoLocations, distanceInKilometers, type Coordinates } from "@/data/mock/location";
import type { MarketMock } from "@/data/mock/markets";
import type { RestaurantMock } from "@/data/mock/restaurants";

type LocationAwareListingsProps =
  | { kind: "restaurants"; items: readonly RestaurantMock[] }
  | { kind: "markets"; items: readonly MarketMock[] };

type SelectedLocation = {
  label: string;
  coordinates: Coordinates;
};

export function LocationAwareListings(props: LocationAwareListingsProps) {
  const departments = [...new Set(demoLocations.map((location) => location.department))];
  const [department, setDepartment] = useState(departments[0] ?? "Montevideo");
  const departmentLocations = demoLocations.filter((location) => location.department === department);
  const [neighborhood, setNeighborhood] = useState("");
  const [selected, setSelected] = useState<SelectedLocation | null>(null);
  const [locationMessage, setLocationMessage] = useState("");
  const [requesting, setRequesting] = useState(false);

  const nearby = useMemo(() => {
    if (!selected) return props.items.map((item) => ({ item, distance: null as number | null }));

    return props.items
      .map((item) => ({
        item,
        distance: item.coordinates
          ? distanceInKilometers(selected.coordinates, item.coordinates)
          : null,
      }))
      .sort((first, second) => (first.distance ?? Number.POSITIVE_INFINITY) - (second.distance ?? Number.POSITIVE_INFINITY));
  }, [props.items, selected]);

  function chooseNeighborhood(value: string, currentDepartment = department) {
    setNeighborhood(value);
    const location = demoLocations.find((item) => item.department === currentDepartment && item.neighborhood === value);
    if (location) {
      setSelected({ label: `${location.neighborhood}, ${location.department}`, coordinates: location });
      setLocationMessage("Distancias aproximadas calculadas con comercios de demostración.");
    }
  }

  function chooseDepartment(value: string) {
    setDepartment(value);
    const firstLocation = demoLocations.find((item) => item.department === value);
    if (firstLocation) chooseNeighborhood(firstLocation.neighborhood, value);
  }

  function requestDeviceLocation() {
    if (!navigator.geolocation) {
      setLocationMessage("Este navegador no ofrece geolocalización. Podés elegir un departamento y barrio manualmente.");
      return;
    }

    setRequesting(true);
    setLocationMessage("Esperando la ubicación del dispositivo…");
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setSelected({
          label: "Ubicación actual del dispositivo",
          coordinates: { latitude: coords.latitude, longitude: coords.longitude },
        });
        setLocationMessage("Distancias aproximadas a comercios de demostración. La ubicación se procesa solo en esta página.");
        setRequesting(false);
      },
      () => {
        setLocationMessage("No pudimos acceder a la ubicación. Podés elegir un departamento y barrio manualmente.");
        setRequesting(false);
      },
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 60000 },
    );
  }

  return (
    <div>
      <section aria-label="Elegir ubicación para ordenar por cercanía" className="mb-6 rounded-2xl border border-border bg-surface p-4 sm:p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div className="min-w-0 flex-1">
            <p className="text-xs font-bold uppercase tracking-[0.12em] text-sage">Buscar cerca de</p>
            <p aria-live="polite" className="mt-1 font-bold text-olive">{selected?.label ?? "Elegí una ubicación"}</p>
          </div>
          <button
            className="inline-flex min-h-11 items-center justify-center rounded-xl border border-olive/25 bg-cream px-4 text-sm font-bold text-olive transition-colors hover:border-olive focus-visible:outline-offset-2 disabled:cursor-wait disabled:opacity-60"
            disabled={requesting}
            onClick={requestDeviceLocation}
            type="button"
          >
            {requesting ? "Buscando ubicación…" : "Usar mi ubicación"}
          </button>
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <label className="text-xs font-bold text-ink/70">
            Departamento
            <select
              className="mt-1.5 min-h-11 w-full rounded-xl border border-border bg-cream px-3 text-sm font-medium text-ink"
              onChange={(event) => chooseDepartment(event.target.value)}
              value={department}
            >
              {departments.map((option) => <option key={option}>{option}</option>)}
            </select>
          </label>
          <label className="text-xs font-bold text-ink/70">
            Barrio o ciudad
            <select
              className="mt-1.5 min-h-11 w-full rounded-xl border border-border bg-cream px-3 text-sm font-medium text-ink"
              onChange={(event) => chooseNeighborhood(event.target.value)}
              value={neighborhood}
            >
              <option value="">Elegí un barrio o ciudad</option>
              {departmentLocations.map((option) => <option key={option.neighborhood} value={option.neighborhood}>{option.neighborhood}</option>)}
            </select>
          </label>
        </div>
        <p aria-live="polite" className="mt-3 text-xs leading-relaxed text-ink/65">
          {locationMessage || "La ubicación se solicita solo al tocar el botón. También podés probar la cercanía con una selección manual."}
        </p>
      </section>

      {nearby.length > 0 ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {nearby.map(({ item, distance }) => {
            const distanceLabel = distance === null ? undefined : `${distance.toFixed(1)} km · demo`;
            if (props.kind === "restaurants") {
              const restaurant = item as RestaurantMock;
              return <RestaurantCard key={restaurant.slug} distanceLabel={distanceLabel} restaurant={restaurant} />;
            }
            const market = item as MarketMock;
            return <MarketCard key={market.slug} distanceLabel={distanceLabel} market={market} />;
          })}
        </div>
      ) : null}
    </div>
  );
}
