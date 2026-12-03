const socket = io();

// 1. Get user's live location
if (navigator.geolocation) {
  navigator.geolocation.watchPosition(
    (position) => {
      const { latitude, longitude } = position.coords;

      socket.emit("send-location", {
        latitude,
        longitude,
      });
    },
    (error) => {
      console.error("Geolocation error:", error);
    },
    {
      enableHighAccuracy: true,
      timeout: 10000,
      maximumAge: 0,
    },
  );
} else {
  console.log("Geolocation is not supported by this browser.");
}

// 2. Initialize Leaflet map
const map = L.map("map").setView([0, 0], 2);

// 3. Add OpenStreetMap tiles
L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
  attribution: "&copy; OpenStreetMap",
}).addTo(map);

// 4. Store markers of all connected users
const markers = {};

// 5. Receive location from server
socket.on("receive-location", (data) => {
  const { latitude, longitude, id } = data;

  // Create marker if it doesn't exist
  if (markers[id]) {
    markers[id].setLatLng([latitude, longitude]);
  } else {
    markers[id] = L.marker([latitude, longitude]).addTo(map);
  }

  // Center map on received location
  map.setView([latitude, longitude], 16);
});

// 6. Remove marker when user disconnects
socket.on("user-disconnected", (id) => {
  if (markers[id]) {
    map.removeLayer(markers[id]);
    delete markers[id];
  }
});
