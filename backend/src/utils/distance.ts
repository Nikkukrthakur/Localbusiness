
interface Coordinates {
  latitude: number;
  longitude: number;
}

export const calculateDistanceKm = (
  origin: Coordinates,
  destination: Coordinates
): number => {
  const earthRadiusKm = 6371;

  const toRadians = (degrees: number): number =>
    (degrees * Math.PI) / 180;

  const latitudeDifference = toRadians(
    destination.latitude - origin.latitude
  );

  const longitudeDifference = toRadians(
    destination.longitude - origin.longitude
  );

  const a =
    Math.sin(latitudeDifference / 2) ** 2 +
    Math.cos(toRadians(origin.latitude)) *
      Math.cos(toRadians(destination.latitude)) *
      Math.sin(longitudeDifference / 2) ** 2;

  const safeA = Math.min(1, Math.max(0, a));

  const centralAngle = 2 * Math.atan2(
    Math.sqrt(safeA),
    Math.sqrt(1 - safeA)
  );

  return Number((earthRadiusKm * centralAngle).toFixed(2));
};
