"use client";

import { useEffect, useMemo, useState } from "react";
import {
  MapContainer,
  TileLayer,
  Marker,
  useMap,
  useMapEvents,
} from "react-leaflet";
import L from "leaflet";

type MapPickerProps = {
  latitude: number | null;
  longitude: number | null;
  onLocationSelect: (latitude: number, longitude: number) => void;
};

const DEFAULT_CENTER: [number, number] = [20.5937, 78.9629];

const markerIcon = L.divIcon({
  className: "",
  html: `
    <div style="
      width: 22px;
      height: 22px;
      background: #111;
      border: 3px solid white;
      border-radius: 50%;
      box-shadow: 0 1px 6px rgba(0,0,0,.45);
    "></div>
  `,
  iconSize: [22, 22],
  iconAnchor: [11, 11],
});

function MapClickHandler({
  onLocationSelect,
}: {
  onLocationSelect: (latitude: number, longitude: number) => void;
}) {
  useMapEvents({
    click(event) {
      onLocationSelect(event.latlng.lat, event.latlng.lng);
    },
  });

  return null;
}

function MapResizeHandler() {
  const map = useMap();

  useEffect(() => {
    const timer = window.setTimeout(() => {
      map.invalidateSize();
    }, 200);

    return () => window.clearTimeout(timer);
  }, [map]);

  return null;
}

export default function MapPicker({
  latitude,
  longitude,
  onLocationSelect,
}: MapPickerProps) {
  const [locationError, setLocationError] = useState("");

  const selectedPosition = useMemo<[number, number] | null>(() => {
    if (
      latitude === null ||
      longitude === null ||
      !Number.isFinite(latitude) ||
      !Number.isFinite(longitude)
    ) {
      return null;
    }

    return [latitude, longitude];
  }, [latitude, longitude]);

  const mapCenter = selectedPosition ?? DEFAULT_CENTER;

  const useCurrentLocation = () => {
    setLocationError("");

    if (!navigator.geolocation) {
      setLocationError("Your browser does not support location access.");
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        onLocationSelect(position.coords.latitude, position.coords.longitude);
      },
      (error) => {
        if (error.code === error.PERMISSION_DENIED) {
          setLocationError(
            "Location permission was denied. Select your store on the map instead.",
          );
        } else if (error.code === error.TIMEOUT) {
          setLocationError("Location request timed out. Please try again.");
        } else {
          setLocationError(
            "Unable to get your location. Select it on the map.",
          );
        }
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 0,
      },
    );
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={useCurrentLocation}
          className="border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-800 transition hover:border-black hover:text-black"
        >
          Use My Current Location
        </button>
      </div>

      {locationError && (
        <p role="alert" className="text-sm text-red-600">
          {locationError}
        </p>
      )}

      <div className="h-[360px] overflow-hidden border border-gray-200">
        <MapContainer
          center={mapCenter}
          zoom={selectedPosition ? 16 : 5}
          scrollWheelZoom
          className="h-full w-full"
        >
          {/* Fix map tile sizing */}
          <MapResizeHandler />

          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />

          <MapClickHandler onLocationSelect={onLocationSelect} />

          {selectedPosition && (
            <Marker
              position={selectedPosition}
              icon={markerIcon}
              draggable
              eventHandlers={{
                dragend(event) {
                  const marker = event.target as L.Marker;
                  const position = marker.getLatLng();
                  onLocationSelect(position.lat, position.lng);
                },
              }}
            />
          )}
        </MapContainer>
      </div>

      {selectedPosition ? (
        <div className="border border-gray-200 bg-gray-50 p-3 text-sm">
          <p className="font-medium text-gray-800">
            <span className="text-gray-500">Latitude:</span>{" "}
            {selectedPosition[0].toFixed(7)}
          </p>
          <p className="mt-1 font-medium text-gray-800">
            <span className="text-gray-500">Longitude:</span>{" "}
            {selectedPosition[1].toFixed(7)}
          </p>
          <p className="mt-2 text-xs text-gray-500">
            Your selected coordinates will be saved with your business profile.
          </p>
        </div>
      ) : (
        <p className="text-sm text-amber-700">
          No store location selected. You must select your business location
          before saving.
        </p>
      )}
    </div>
  );
}
