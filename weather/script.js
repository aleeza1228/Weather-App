const API_KEY = "00d3dc7c922f408e87132049251310";
const SEARCH_URL = (q) =>
  `https://api.weatherapi.com/v1/search.json?key=${API_KEY}&q=${encodeURIComponent(
    q
  )}`;
const CURRENT_URL = (q) =>
  `https://api.weatherapi.com/v1/current.json?key=${API_KEY}&q=${encodeURIComponent(
    q
  )}&aqi=no`;

const cityInput = document.getElementById("cityInput");
const suggestionsEl = document.getElementById("suggestions");
const locationEl = document.getElementById("location");
const temperatureEl = document.getElementById("temperature");
const conditionTextEl = document.getElementById("conditionText");
const weatherIconEl = document.getElementById("weatherIcon");
const metaEl = document.getElementById("meta");
const detailsEl = document.getElementById("details");
const extraDetailsEl = document.getElementById("extraDetails");

let debounceTimer = null;
function debounce(fn, wait) {
  return (...args) => {
    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(() => fn(...args), wait);
  };
}

// Fetch city suggestions
async function fetchSuggestions(q) {
  if (!q || q.length < 1) return [];
  const res = await fetch(SEARCH_URL(q));
  return res.ok ? await res.json() : [];
}

function renderSuggestions(items) {
  if (!items.length) return (suggestionsEl.innerHTML = "");
  const list = document.createElement("div");
  list.className = "suggest-list";
  items.slice(0, 8).forEach((it) => {
    const div = document.createElement("div");
    div.className = "suggest-item";
    div.textContent = `${it.name}${it.region ? ", " + it.region : ""}, ${
      it.country
    }`;
    div.addEventListener("click", () => selectSuggestion(it));
    list.appendChild(div);
  });
  suggestionsEl.innerHTML = "";
  suggestionsEl.appendChild(list);
}

const debouncedInput = debounce(async (e) => {
  const q = e.target.value.trim();
  if (!q) return renderSuggestions([]);
  const items = await fetchSuggestions(q);
  renderSuggestions(items);
}, 300);
cityInput.addEventListener("input", debouncedInput);

async function selectSuggestion(item) {
  cityInput.value = `${item.name}${item.region ? ", " + item.region : ""}, ${
    item.country
  }`;
  renderSuggestions([]);
  await loadWeather(item.name);
}

async function loadWeather(q) {
  locationEl.textContent = "Loading...";
  temperatureEl.textContent = "";
  conditionTextEl.textContent = "";
  weatherIconEl.style.display = "none";

  const res = await fetch(CURRENT_URL(q));
  if (!res.ok) return (locationEl.textContent = "City not found or API error");
  const data = await res.json();
  renderWeather(data);
}

function renderWeather(data) {
  const loc = `${data.location.name}, ${
    data.location.region || data.location.country
  }`;
  const temp_c = data.current.temp_c;
  const cond = data.current.condition.text;
  const icon = data.current.condition.icon;
  const humidity = data.current.humidity;
  const wind_kph = data.current.wind_kph;
  const wind_dir = data.current.wind_dir;
  const feels_c = data.current.feelslike_c;
  const vis_km = data.current.vis_km;
  const uv = data.current.uv;
  const is_day = data.current.is_day;

  locationEl.textContent = loc;
  temperatureEl.innerHTML = `${Math.round(
    temp_c
  )}<span style="font-size:18px;">°C</span>`;
  conditionTextEl.textContent = cond;

  if (icon) {
    weatherIconEl.src = icon.startsWith("//") ? "https:" + icon : icon;
    weatherIconEl.alt = cond;
    weatherIconEl.style.display = "block";
  }

  metaEl.innerHTML = `
    <div class="chip">Humidity: ${humidity}%</div>
    <div class="chip">Wind: ${wind_kph} kph ${wind_dir}</div>
    <div class="chip">Feels: ${Math.round(feels_c)} °C</div>
  `;

  detailsEl.innerHTML = `
    <div class="chip">Local time: ${data.location.localtime}</div>
    <div class="chip">Latitude: ${data.location.lat}</div>
    <div class="chip">Longitude: ${data.location.lon}</div>
  `;

  extraDetailsEl.innerHTML = `
    <div class="chip">Visibility: ${vis_km} km</div>
    <div class="chip">UV index: ${uv}</div>
    <div class="chip">Wind gust: ${data.current.gust_kph || "N/A"} kph</div>
  `;

  applyBackground(temp_c, is_day);
  updateBackground(cond, is_day);

}

// function applyBackground(tempC, isDay) {
//   document.body.className = "";
//   if (!isDay) return document.body.classList.add("night");
//   if (tempC >= 30) document.body.classList.add("hot");
//   else if (tempC >= 20) document.body.classList.add("warm");
//   else if (tempC >= 10) document.body.classList.add("cool");
//   else document.body.classList.add("cold");
// }

function updateBackground(conditionText, isDay) {
  const body = document.body;
  let backgroundImage = "images/default.jpg"; // fallback

  const condition = conditionText.toLowerCase();

  if (!isDay) {
    backgroundImage = "night.jpg";
  } else if (condition.includes("sun") || condition.includes("clear")) {
    backgroundImage = "sunny.webp";
  } else if (condition.includes("cloud")) {
    backgroundImage = "cloudy.webp";
  } else if (condition.includes("rain")) {
    backgroundImage = "rainy.jpg";
  } else if (condition.includes("snow")) {
    backgroundImage = "snowy.jpg";
  } else if (condition.includes("fog") || condition.includes("mist")) {
    backgroundImage = "fogy.jpg";
  }

  body.style.background = `url('${backgroundImage}') no-repeat center center/cover`;
}

// function displayWeather(data) {
//   cityName.textContent = `${data.location.name}, ${data.location.country}`;
//   temperature.textContent = `${data.current.temp_c}°C`;
//   condition.textContent = data.current.condition.text;
//   humidity.textContent = `${data.current.humidity}%`;
//   wind.textContent = `${data.current.wind_kph} km/h`;
//   weatherIcon.src = `https:${data.current.condition.icon}`;

//   updateBackground(data.current.condition.text, data.current.is_day);
// }

cityInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter") {
    const q = cityInput.value.trim();
    if (q) loadWeather(q);
    renderSuggestions([]);
  }
});

document.addEventListener("click", (e) => {
  if (!suggestionsEl.contains(e.target) && e.target !== cityInput) {
    renderSuggestions([]);
  }
});

// auto detect location
if (navigator.geolocation) {
  navigator.geolocation.getCurrentPosition(
    (pos) => loadWeather(`${pos.coords.latitude},${pos.coords.longitude}`),
    () => {}
  );
}

