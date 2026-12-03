const socket = io();

// Store markers
const markers = {};

// Track last location sent
let lastLocation = null;
let lastSentTime = 0;

// Get live location
if (navigator.geolocation) {
  navigator.geolocation.watchPosition(
    (position) => {
      const { latitude, longitude } = position.coords;

      const now = Date.now();

      // Avoid unnecessary updates
      if (lastLocation) {
        const distance = Math.sqrt(
          Math.pow(latitude - lastLocation.latitude, 2) +
            Math.pow(longitude - lastLocation.longitude, 2),
        );

        // Ignore tiny movements
        if (distance < 0.00005 && now - lastSentTime < 1000) {
          return;
        }
      }

      lastLocation = { latitude, longitude };
      lastSentTime = now;

      socket.volatile.emit("send-location", {
        latitude,
        longitude,
      });
    },
    (error) => {
      console.error("Location error:", error.message);
    },
    {
      enableHighAccuracy: true,
      timeout: 10000,
      maximumAge: 1000,
    },
  );
} else {
  console.log("Geolocation not supported.");
}

// Initialize map
const map = L.map("map").setView([0, 0], 2);

// Map tiles
L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
  attribution: "&copy; OpenStreetMap",
}).addTo(map);

// Prevent constant map jumping
let firstLocationReceived = false;

// Receive other users' locations
socket.on("receive-location", (data) => {
  const { latitude, longitude, id } = data;

  if (markers[id]) {
    // Update existing marker
    markers[id].setLatLng([latitude, longitude]);
  } else {
    // Create new marker
    markers[id] = L.marker([latitude, longitude]).addTo(map);
  }

  // Center map only on first location
  if (!firstLocationReceived) {
    map.setView([latitude, longitude], 16);
    firstLocationReceived = true;
  }
});

// Remove disconnected users
socket.on("user-disconnected", (id) => {
  if (markers[id]) {
    map.removeLayer(markers[id]);
    delete markers[id];
  }
});
