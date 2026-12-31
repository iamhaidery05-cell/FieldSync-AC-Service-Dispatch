import * as L from "leaflet";
import { Api } from "./api";
export function drawMap(rows: any[]) {
  const map = L.map("map").setView([31.505, 74.35], 11);
  L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
    attribution:
      '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    maxZoom: 19,
  })
    .on("tileerror", () => {
      const warning = document.getElementById("tiles");
      if (warning)
        warning.textContent =
          "Some tiles are unavailable. See coordinates below.";
    })
    .addTo(map);
  const points: L.LatLngTuple[] = [];
  for (const row of rows) {
    const point: L.LatLngTuple = [row.lat, row.lng];
    points.push(point);
    const label = document.createElement("b");
    label.textContent = row.name + " · " + (row.title || "Between visits");
    L.circleMarker(point, {
      radius: 10,
      color: "#fff",
      fillColor: "#007b74",
      fillOpacity: 1,
    })
      .addTo(map)
      .bindTooltip(label, { permanent: true });
  }
  if (points.length) map.fitBounds(points, { padding: [90, 55], maxZoom: 15 });
  return () => map.remove();
}
export class Tracking {
  constructor(
    private api: Api,
    private changed: () => void,
  ) {}
  running = false;
  message = "GPS paused on this device.";
  private timer: any;
  private generation = 0;
  stop() {
    this.running = false;
    clearInterval(this.timer);
    this.generation++;
    this.message = "GPS paused on this device.";
    this.changed();
  }
  start(ends: string) {
    this.stop();
    const gen = this.generation;
    if (!navigator.geolocation) {
      this.message = "GPS needs HTTPS and location permission.";
      return;
    }
    this.running = true;
    this.message = "Finding your position…";
    const tick = async () => {
      if (gen !== this.generation) return;
      if (Date.now() >= Date.parse(ends)) {
        this.stop();
        return;
      }
      if (document.hidden || !navigator.onLine) return;
      try {
        const duty = await this.api.request("duty");
        if (gen !== this.generation) return;
        if (!duty.active) {
          this.stop();
          return;
        }
        navigator.geolocation.getCurrentPosition(
          async (p) => {
            if (gen !== this.generation || Date.now() >= Date.parse(ends))
              return;
            try {
              const { latitude: lat, longitude: lng, accuracy } = p.coords;
              await this.api.request("locations", "POST", {
                lat,
                lng,
                accuracy,
              });
              if (gen === this.generation)
                this.message =
                  "Position shared · " + new Date().toLocaleTimeString();
            } catch (e: any) {
              if (gen === this.generation) {
                if ([401, 403].includes(e.status)) this.stop();
                this.message = "GPS update failed. Check duty and connection.";
              }
            }
            this.changed();
          },
          () => {
            if (gen === this.generation) {
              this.stop();
              this.message = "Position unavailable. Allow GPS, then resume.";
              this.changed();
            }
          },
          { timeout: 10000, maximumAge: 0, enableHighAccuracy: true },
        );
      } catch {
        if (gen === this.generation) {
          this.message = "Waiting for connection. No position collected.";
          this.changed();
        }
      }
    };
    this.timer = setInterval(tick, 35000);
    void tick();
  }
}
