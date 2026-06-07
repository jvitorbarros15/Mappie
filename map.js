let map = null;
let pinMarker = null;

export function initMap() {
  if (map) return;
  map = L.map("guess-map").setView([20, 0], 2);
  L.tileLayer("https://{s}.basemaps.cartocdn.com/light_nolabels/{z}/{x}/{y}{r}.png", {
    attribution: '&copy; <a href="https://www.carto.com/">CARTO</a>',
    maxZoom: 18,
  }).addTo(map);
}

export function dropPin(latlng) {
  if (pinMarker) {
    map.removeLayer(pinMarker);
  }
  pinMarker = L.marker(latlng).addTo(map);
  map.setView(latlng, 3);
}

export function revealPin(countryName, flagUrl) {
  if (!pinMarker) return;
  pinMarker
    .bindPopup(
      `<div class="map-popup"><img src="${flagUrl}" alt="${countryName}" /><strong>${countryName}</strong></div>`
    )
    .openPopup();
  map.setView(pinMarker.getLatLng(), 3);
}

export function clearMap() {
  if (pinMarker) {
    map.removeLayer(pinMarker);
    pinMarker = null;
  }
  map.closePopup();
  map.setView([20, 0], 2);
}
