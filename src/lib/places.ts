export type Place = { city: string; zone: string };

/** Big cities people search for that don't have a time zone named after them. */
const EXTRA_PLACES: Place[] = [
  { city: "Abu Dhabi", zone: "Asia/Dubai" },
  { city: "Atlanta", zone: "America/New_York" },
  { city: "Austin", zone: "America/Chicago" },
  { city: "Barcelona", zone: "Europe/Madrid" },
  { city: "Beijing", zone: "Asia/Shanghai" },
  { city: "Bengaluru", zone: "Asia/Kolkata" },
  { city: "Boston", zone: "America/New_York" },
  { city: "Cape Town", zone: "Africa/Johannesburg" },
  { city: "Delhi", zone: "Asia/Kolkata" },
  { city: "Edinburgh", zone: "Europe/London" },
  { city: "Geneva", zone: "Europe/Zurich" },
  { city: "Hanoi", zone: "Asia/Bangkok" },
  { city: "Hyderabad", zone: "Asia/Kolkata" },
  { city: "Miami", zone: "America/New_York" },
  { city: "Milan", zone: "Europe/Rome" },
  { city: "Montreal", zone: "America/Toronto" },
  { city: "Mumbai", zone: "Asia/Kolkata" },
  { city: "Munich", zone: "Europe/Berlin" },
  { city: "Osaka", zone: "Asia/Tokyo" },
  { city: "Rio de Janeiro", zone: "America/Sao_Paulo" },
  { city: "San Francisco", zone: "America/Los_Angeles" },
  { city: "Seattle", zone: "America/Los_Angeles" },
  { city: "Washington, D.C.", zone: "America/New_York" },
];

/** Browsers still list some zones under names the cities no longer use. */
const CURRENT_NAMES: Record<string, string> = {
  Calcutta: "Kolkata",
  Katmandu: "Kathmandu",
  Rangoon: "Yangon",
  Saigon: "Ho Chi Minh City",
};

export function listPlaces(): Place[] {
  const zones = Intl.supportedValuesOf("timeZone").filter(
    (zone) => zone.includes("/") && !zone.startsWith("Etc/"),
  );
  return [...zones.map(placeOfZone), ...EXTRA_PLACES].sort((a, b) =>
    a.city.localeCompare(b.city),
  );
}

export function placeOfZone(zone: string): Place {
  const name = (zone.split("/").at(-1) ?? zone).replaceAll("_", " ");
  return { city: CURRENT_NAMES[name] ?? name, zone };
}

export function localPlace(): Place {
  return placeOfZone(Intl.DateTimeFormat().resolvedOptions().timeZone);
}
