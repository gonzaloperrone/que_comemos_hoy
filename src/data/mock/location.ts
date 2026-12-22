export type Coordinates = {
  latitude: number;
  longitude: number;
};

export type DatedPrice = {
  amount: number;
  currency: "UYU";
  updatedAt: string;
  source?: string;
};

export type ProductPrice = DatedPrice & {
  productName: string;
};

export type DemoContactLinks = {
  phone?: string;
  whatsappUrl?: string;
  instagramUrl?: string;
  websiteUrl?: string;
  directionsUrl?: string;
};

export type DemoLocation = Coordinates & {
  department: string;
  neighborhood: string;
};

export const demoLocations: readonly DemoLocation[] = [
  { department: "Montevideo", neighborhood: "Ciudad Vieja", latitude: -34.9064, longitude: -56.2115 },
  { department: "Montevideo", neighborhood: "Centro", latitude: -34.9057, longitude: -56.1911 },
  { department: "Montevideo", neighborhood: "Cordón", latitude: -34.9024, longitude: -56.1784 },
  { department: "Montevideo", neighborhood: "Pocitos", latitude: -34.9172, longitude: -56.1527 },
  { department: "Montevideo", neighborhood: "Parque Rodó", latitude: -34.9161, longitude: -56.1719 },
  { department: "Montevideo", neighborhood: "Carrasco", latitude: -34.8852, longitude: -56.0612 },
  { department: "Canelones", neighborhood: "Ciudad de la Costa", latitude: -34.8174, longitude: -55.9586 },
  { department: "Canelones", neighborhood: "Las Piedras", latitude: -34.7302, longitude: -56.2192 },
];

export function distanceInKilometers(from: Coordinates, to: Coordinates) {
  const radians = (degrees: number) => (degrees * Math.PI) / 180;
  const earthRadiusKm = 6371;
  const latitudeDelta = radians(to.latitude - from.latitude);
  const longitudeDelta = radians(to.longitude - from.longitude);
  const startLatitude = radians(from.latitude);
  const endLatitude = radians(to.latitude);
  const haversine =
    Math.sin(latitudeDelta / 2) ** 2 +
    Math.cos(startLatitude) * Math.cos(endLatitude) * Math.sin(longitudeDelta / 2) ** 2;

  return 2 * earthRadiusKm * Math.atan2(Math.sqrt(haversine), Math.sqrt(1 - haversine));
}
