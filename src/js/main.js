const navLinks = document.querySelectorAll(".nav-item");
const sections = document.querySelectorAll(".view");
const pageTitle = document.getElementById("page-title");
const sidebarOverlay = document.getElementById("sidebar-overlay");
const mobileMenuBtn = document.getElementById("mobile-menu-btn");
const sidebar = document.getElementById("sidebar");

const searchBtn = document.getElementById("global-search-btn");
const countrySelect = document.getElementById("global-country");
const citySelect = document.getElementById("global-city");
const yearSelect = document.getElementById("global-year");
const selectedDestination = document.getElementById("selected-destination");
const clearSelectionBtn = document.getElementById("clear-selection-btn");

const holidaysContent = document.getElementById("holidays-content");
const eventsContent = document.getElementById("events-content");
const lwContent = document.getElementById("lw-content");
const myPlansContent = document.getElementById("plans-content");
const plansCountBadge = document.getElementById("plans-count");

const loadingOverlay = document.getElementById("loading-overlay");

document.addEventListener("DOMContentLoaded", () => {
  Navigation();
  populateCountries();
  initSearch();
  initCurrency(); 
  initMyPlans();
  updatePlansBadge();
  updateDateTime();
});

const saveLocalStorage = {
  getPlans() {
    const plans = localStorage.getItem("wanderlust_plans");
    return plans ? JSON.parse(plans) : [];
  },

  addPlan(plan) {
    const plans = this.getPlans();
    if (!plans.some((p) => p.id === plan.id && p.type === plan.type)) {
      plans.push(plan);
      localStorage.setItem("wanderlust_plans", JSON.stringify(plans));
      return true;
    }
    return false;
  },

  removePlan(planId) {
    let plans = this.getPlans();
    plans = plans.filter((plan) => plan.id !== planId);
    localStorage.setItem("wanderlust_plans", JSON.stringify(plans));
  },



  clearAllPlans() {
    localStorage.removeItem("wanderlust_plans");
  }
};

function Navigation() {
  navLinks.forEach((link) => {
    link.addEventListener("click", (e) => {
      e.preventDefault();

      navLinks.forEach((nav) => nav.classList.remove("active"));
      link.classList.add("active");

      const sectionId = link.getAttribute("data-view");
      const targetSection = document.getElementById(`${sectionId}-view`);

      if (targetSection) {
        sections.forEach((section) => section.classList.remove("active"));
        targetSection.classList.add("active");

        const newTitle = link.querySelector("span").textContent;
        if (pageTitle) {
          pageTitle.textContent = newTitle;
        }

        if (sectionId === "my-plans") {
          renderMyPlans();
        }
      }
    });
  });
}

const API_KEYS = {
  ticketmaster: "VwECw2OiAzxVzIqnwmKJUG41FbeXJk1y",
  exchangeRate: "805842951e5953ad31497176"
};

const API = {
  async fetchCountries() {
    try {
      const response = await fetch("https://date.nager.at/api/v3/AvailableCountries");
      if (!response.ok) throw new Error("Failed to fetch countries");
      return await response.json();
    } catch (error) {
      console.error("Error fetching countries:", error);
      return [];
    }
  },

  async fetchCountryDetails(countryCode) {
    try {
      const response = await fetch(`https://restcountries.com/v3.1/alpha/${countryCode}`);
      if (!response.ok) throw new Error("Failed to fetch country details");
      const data = await response.json();
      return data[0]; 
    } catch (error) {
      console.error("Error fetching country details:", error);
      return null;
    }
  },

  async fetchHolidays(countryCode, year) {
    try {
      const response = await fetch(`https://date.nager.at/api/v3/PublicHolidays/${year}/${countryCode}`);
      if (!response.ok) throw new Error("Failed to fetch holidays");
      return await response.json();
    } catch (error) {
      console.error("Error fetching holidays:", error);
      return [];
    }
  },

  async fetchEvents(countryCode, city) {
    try {
      const cityParam = city ? encodeURIComponent(city) : "";
      const response = await fetch(`https://app.ticketmaster.com/discovery/v2/events.json?apikey=${API_KEYS.ticketmaster}&city=${cityParam}&countryCode=${countryCode}&size=20&sort=date,asc`);
      if (!response.ok) throw new Error("Failed to fetch events");
      return await response.json();
    } catch (error) {
      console.error("Error fetching events:", error);
      return {};
    }
  },

  async fetchLongWeekends(countryCode, year) {
    try {
      const response = await fetch(`https://date.nager.at/api/v3/LongWeekend/${year}/${countryCode}`);
      if (!response.ok) throw new Error("Failed to fetch long weekends");
      return await response.json();
    } catch (error) {
      console.error("Error fetching long weekends:", error);
      return [];
    }
  },

  async fetchWeather(lat, lng) {
    try {
      const response = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lng}&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m,uv_index&hourly=temperature_2m,weather_code,precipitation_probability&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,sunrise,sunset&timezone=auto`);
      if (!response.ok) throw new Error("Failed to fetch weather");
      return await response.json();
    } catch (error) {
      console.error("Error fetching weather:", error);
      return null;
    }
  },

  async fetchCurrency(baseCurrency) {
    try {
      const response = await fetch(`https://v6.exchangerate-api.com/v6/${API_KEYS.exchangeRate}/latest/${baseCurrency}`);
      if (!response.ok) throw new Error("Failed to fetch currency rates");
      return await response.json();
    } catch (error) {
      console.error("Error fetching currency:", error);
      return null;
    }
  },

  async fetchSunTimes(lat, lng, date) {
    try {
      const dateStr = date || new Date().toISOString().split('T')[0];
      const response = await fetch(`https://api.sunrise-sunset.org/json?lat=${lat}&lng=${lng}&date=${dateStr}&formatted=0`);
      if (!response.ok) throw new Error("Failed to fetch sun times");
      return await response.json();
    } catch (error) {
      console.error("Error fetching sun times:", error);
      return null;
    }
  },

  async fetchCities(countryName) {
    try {
      const response = await fetch("https://countriesnow.space/api/v0.1/countries/cities", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ country: countryName }),
      });
      if (!response.ok) throw new Error("Failed to fetch cities");
      const data = await response.json();
      return data.data; 
    } catch (error) {
      console.error("Error fetching cities:", error);
      return [];
    }
  }
};

async function populateCountries() {
  if (!countrySelect) return;
  
  try {
    const countries = await API.fetchCountries();
    if (countries && countries.length > 0) {
        while (countrySelect.options.length > 1) {
            countrySelect.remove(1);
        }
      
      countries.forEach(country => {
        const option = document.createElement("option");
        option.value = country.countryCode; 
        option.textContent = country.name;
        option.setAttribute("data-name", country.name);
        countrySelect.appendChild(option);
      });

      countrySelect.addEventListener("change", async (e) => {
          const selectedOption = countrySelect.options[countrySelect.selectedIndex];
          const countryName = selectedOption.getAttribute("data-name");
          const countryCode = selectedOption.value;
          
          if (countryName) {
              populateCities(countryName);
              
              try {
                  const details = await API.fetchCountryDetails(countryCode);
                  if (details && details.capital) {
                      const capital = details.capital[0];
                      setTimeout(() => {
                          if (citySelect) citySelect.value = capital;
                      }, 1000); 
                  }
              } catch (err) {
                  console.error("Failed to fetch capital for default selection");
              }
          } else {
              if (citySelect) {
                  citySelect.innerHTML = '<option value="">Select City</option>';
              }
          }
      });
    }
  } catch (error) {
    console.error("Failed to populate countries", error);
  }
}

async function populateCities(countryName) {
    if (!citySelect) return;
    
    citySelect.innerHTML = '<option>Loading...</option>';
    citySelect.disabled = true;

    try {
        const cities = await API.fetchCities(countryName);
        citySelect.innerHTML = '<option value="">Select City</option>';
        
        if (cities && cities.length > 0) {
            cities.forEach(city => {
                const opt = document.createElement("option");
                opt.value = city;
                opt.textContent = city;
                citySelect.appendChild(opt);
            });
        } else {
            const opt = document.createElement("option");
            opt.textContent = "No cities found";
            citySelect.appendChild(opt);
        }
    } catch (e) {
        console.error(e);
        citySelect.innerHTML = '<option value="">Failed to load</option>';
    } finally {
        citySelect.disabled = false;
    }
}

function renderCountryInfo(country, sunTimes, currencyRates) {
    const container = document.getElementById("dashboard-country-info");
    if (!container) return;

    const name = country.name.common;
    const officialName = country.name.official;
    const region = `${country.region} • ${country.subregion}`;
    const capital = country.capital ? country.capital[0] : "N/A";
    const population = country.population.toLocaleString();
    const area = country.area.toLocaleString() + " km²";
    const continent = country.continents ? country.continents[0] : "N/A";
    const callingCode = country.idd ? (country.idd.root + (country.idd.suffixes ? country.idd.suffixes[0] : "")) : "N/A";
    const drivingSide = country.car ? country.car.side : "right";
    const weekStart = country.startOfWeek || "monday";
    const currencyCode = country.currencies ? Object.keys(country.currencies)[0] : "N/A";
    const currencyName = country.currencies ? country.currencies[currencyCode].name : "";
    const currencySymbol = country.currencies ? country.currencies[currencyCode].symbol : "";
    const languages = country.languages ? Object.values(country.languages).join(", ") : "N/A";
    const neighbors = country.borders || [];

    const timeZone = country.timezones ? country.timezones[0] : "UTC";

    container.innerHTML = `
      <div class="dashboard-country-header">
        <img src="${country.flags.png}" alt="${name}" class="dashboard-country-flag">
        <div class="dashboard-country-title">
          <h3>${name}</h3>
          <p class="official-name">${officialName}</p>
          <span class="region"><i class="fa-solid fa-location-dot"></i> ${region}</span>
        </div>
      </div>

      <div class="dashboard-local-time">
        <div class="local-time-display">
          <i class="fa-solid fa-clock"></i>
          <span class="local-time-value">${timeZone}</span>
        </div>
      </div>

      <div class="dashboard-country-grid">
        <div class="dashboard-country-detail"><i class="fa-solid fa-building-columns"></i><span class="label">Capital</span><span class="value">${capital}</span></div>
        <div class="dashboard-country-detail"><i class="fa-solid fa-users"></i><span class="label">Population</span><span class="value">${population}</span></div>
        <div class="dashboard-country-detail"><i class="fa-solid fa-ruler-combined"></i><span class="label">Area</span><span class="value">${area}</span></div>
        <div class="dashboard-country-detail"><i class="fa-solid fa-globe"></i><span class="label">Continent</span><span class="value">${continent}</span></div>
        <div class="dashboard-country-detail"><i class="fa-solid fa-phone"></i><span class="label">Calling Code</span><span class="value">${callingCode}</span></div>
        <div class="dashboard-country-detail"><i class="fa-solid fa-car"></i><span class="label">Driving Side</span><span class="value">${drivingSide}</span></div>
        <div class="dashboard-country-detail"><i class="fa-solid fa-calendar-week"></i><span class="label">Week Starts</span><span class="value">${weekStart}</span></div>
      </div>

      <div class="dashboard-country-extras">
        <div class="dashboard-country-extra">
          <h4><i class="fa-solid fa-coins"></i> Currency</h4>
          <div class="extra-tags"><span class="extra-tag">${currencyName} (${currencyCode} ${currencySymbol})</span></div>
        </div>
        <div class="dashboard-country-extra">
          <h4><i class="fa-solid fa-language"></i> Languages</h4>
          <div class="extra-tags"><span class="extra-tag">${languages}</span></div>
        </div>
        <div class="dashboard-country-extra">
          <h4><i class="fa-solid fa-map-location-dot"></i> Neighbors</h4>
          <div class="extra-tags">
            ${neighbors.length ? neighbors.map(n => `<span class="extra-tag border-tag">${n}</span>`).join('') : '<span class="extra-tag">None</span>'}
          </div>
        </div>
      </div>

      <div class="dashboard-country-actions">
        <a href="${country.maps.googleMaps}" target="_blank" class="btn-map-link"><i class="fa-solid fa-map"></i> View on Google Maps</a>
      </div>
    `;
}

function renderWeather(data, cityName) {
    const weatherContent = document.getElementById("weather-content");
    if (!weatherContent || !data || !data.current) return;
    
    const current = data.current;
    const daily = data.daily;
    const hourly = data.hourly;
    
    const getWeatherIcon = (code) => {
        if (code === 0) return "fa-sun";
        if (code < 3) return "fa-cloud-sun";
        if (code < 50) return "fa-cloud";
        if (code < 60) return "fa-cloud-rain";
        if (code < 80) return "fa-bolt";
        return "fa-snowflake";
    };

    const temp = current.temperature_2m;
    const feels = current.apparent_temperature;
    const wind = current.wind_speed_10m;
    const humidity = current.relative_humidity_2m;
    const wCode = current.weather_code;
    const icon = getWeatherIcon(wCode);

    let daysHtml = '';
    for(let i=0; i<7; i++) {
        const dayDate = new Date(daily.time[i]);
        const dayName = i === 0 ? "Today" : dayDate.toLocaleDateString('en-US', { weekday: 'short' });
        const dateStr = dayDate.toLocaleDateString('en-US', { day: 'numeric', month: 'short' });
        const max = Math.round(daily.temperature_2m_max[i]);
        const min = Math.round(daily.temperature_2m_min[i]);
        const dIcon = getWeatherIcon(daily.weather_code[i]);
        
        daysHtml += `
            <div class="forecast-day ${i===0?'today':''}">
                <div class="forecast-day-name"><span class="day-label">${dayName}</span><span class="day-date">${dateStr}</span></div>
                <div class="forecast-icon"><i class="fa-solid ${dIcon}"></i></div>
                <div class="forecast-temps"><span class="temp-max">${max}°</span><span class="temp-min">${min}°</span></div>
            </div>
        `;
    }

    weatherContent.innerHTML = `
        <div class="weather-hero-card weather-sunny">
          <div class="weather-location">
            <i class="fa-solid fa-location-dot"></i>
            <span>${cityName}</span>
            <span class="weather-time">${new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</span>
          </div>
          <div class="weather-hero-main">
            <div class="weather-hero-left">
              <div class="weather-hero-icon"><i class="fa-solid ${icon}"></i></div>
              <div class="weather-hero-temp">
                <span class="temp-value">${Math.round(temp)}</span>
                <span class="temp-unit">°C</span>
              </div>
            </div>
            <div class="weather-hero-right">
              <div class="weather-condition">Code: ${wCode}</div>
              <div class="weather-feels">Feels like ${Math.round(feels)}°C</div>
              <div class="weather-high-low">
                <span class="high"><i class="fa-solid fa-arrow-up"></i> ${Math.round(daily.temperature_2m_max[0])}°</span>
                <span class="low"><i class="fa-solid fa-arrow-down"></i> ${Math.round(daily.temperature_2m_min[0])}°</span>
              </div>
            </div>
          </div>
        </div>

        <div class="weather-details-grid">
          <div class="weather-detail-card">
            <div class="detail-icon humidity"><i class="fa-solid fa-droplet"></i></div>
            <div class="detail-info"><span class="detail-label">Humidity</span><span class="detail-value">${humidity}%</span></div>
          </div>
          <div class="weather-detail-card">
            <div class="detail-icon wind"><i class="fa-solid fa-wind"></i></div>
            <div class="detail-info"><span class="detail-label">Wind</span><span class="detail-value">${wind} km/h</span></div>
          </div>
        </div>

        <div class="weather-section">
          <h3 class="weather-section-title"><i class="fa-solid fa-calendar-week"></i> 7-Day Forecast</h3>
          <div class="forecast-list">
            ${daysHtml}
          </div>
        </div>
    `;
}

function initSearch() {
  if (searchBtn) {
    searchBtn.addEventListener("click", async () => {
      const countryCode = countrySelect.value;
      const year = yearSelect.value;
      
      if (!countryCode) {
        showToast("Please select a country", "error");
        return;
      }

      showLoading(true);

      try {
        const countryData = await API.fetchCountryDetails(countryCode);
        
        if (!countryData) {
            throw new Error("Could not fetch country details");
        }

        const capital = countryData.capital ? countryData.capital[0] : "Unknown";
        const [lat, lng] = countryData.capitalInfo && countryData.capitalInfo.latlng ? countryData.capitalInfo.latlng : [0, 0];
        const currencyCode = countryData.currencies ? Object.keys(countryData.currencies)[0] : "USD";

        if (selectedDestination) {
            const flag = document.getElementById("selected-country-flag");
            const name = document.getElementById("selected-country-name");
            const cityName = document.getElementById("selected-city-name");
            
            if (flag) flag.src = countryData.flags.png;
            if (name) name.textContent = countryData.name.common;
            if (cityName) cityName.textContent = `• ${capital}`;
            selectedDestination.classList.remove('d-none');
        }

        const selectedCity = citySelect && citySelect.value ? citySelect.value : capital;

        const [holidays, events, weekends, weather, currencyRates, sunTimes] = await Promise.all([
          API.fetchHolidays(countryCode, year),
          API.fetchEvents(countryCode, selectedCity),
          API.fetchLongWeekends(countryCode, year),
          API.fetchWeather(lat, lng),
          API.fetchSunTimes(lat, lng)
        ]);

        renderCountryInfo(countryData, sunTimes, currencyRates);
        renderHolidays(holidays, countryData.name.common);
        renderEvents(events, selectedCity);
        renderLongWeekends(weekends);
        renderWeather(weather, capital);
        renderSunTimes(sunTimes, selectedCity); 
        
      const currencyToSelect = document.getElementById("currency-to");
        if (currencyToSelect && currencyCode) {
            let exists = false;
            for(let i=0; i<currencyToSelect.options.length; i++) {
                if(currencyToSelect.options[i].value === currencyCode) exists = true;
            }
            if(!exists) {
                const opt = document.createElement("option");
                opt.value = currencyCode;
                opt.textContent = `${currencyCode}`;
                currencyToSelect.appendChild(opt);
            }
            currencyToSelect.value = currencyCode;
        }

        showToast(`Exploration data loaded for ${countryData.name.common}!`, "success");

      } catch (error) {
        console.error(error);
        showToast("Failed to load data. Please check connection.", "error");
      } finally {
        showLoading(false);
      }
    });
  }
}

function renderHolidays(data, countryName) {
  if (!holidaysContent) return;
  holidaysContent.innerHTML = ""; 

  // Update the header text with the country name
  const headerText = document.getElementById('holidays-header-text');
  if (headerText && countryName) {
    headerText.textContent = `Browse public holidays for ${countryName} and plan your trips around them`;
  }

  if (!data || data.length === 0) {
    holidaysContent.innerHTML = "<p>No holidays found for this selection.</p>";
    return;
  }

  data.forEach(holiday => {
    const card = document.createElement("div");
    card.className = "holiday-card";
    
    const dateObj = new Date(holiday.date);
    const day = dateObj.getDate();
    const month = dateObj.toLocaleString('default', { month: 'short' });
    const dayName = dateObj.toLocaleString('default', { weekday: 'long' });

    card.innerHTML = `
      <div class="holiday-card-header">
        <div class="holiday-date-box"><span class="day">${day}</span><span class="month">${month}</span></div>
        <button class="holiday-action-btn save-btn" data-id="${holiday.date}-${holiday.name}" data-type="holiday"><i class="fa-regular fa-heart"></i></button>
      </div>
      <h3>${holiday.name}</h3>
      <p class="holiday-name">${holiday.localName || holiday.name}</p>
      <div class="holiday-card-footer">
        <span class="holiday-day-badge"><i class="fa-regular fa-calendar"></i> ${dayName}</span>
        <span class="holiday-type-badge">${holiday.types ? holiday.types[0] : 'Public'}</span>
      </div>
    `;
    
    const saveBtn = card.querySelector(".save-btn");
    saveBtn.onclick = () => saveItem({
      id: `${holiday.date}-${holiday.name}`, 
      type: 'holiday',
      title: holiday.name,
      date: holiday.date,
      subtitle: dayName
    });

    holidaysContent.appendChild(card);
  });
}

function renderEvents(data, cityName) {
  if (!eventsContent) return;
  eventsContent.innerHTML = "";
  
  // Update the header text with the city name
  const headerText = document.getElementById('events-header-text');
  if (headerText && cityName) {
    headerText.textContent = `Discover concerts, sports, theatre and more in ${cityName}`;
  }
  
  const events = data && data._embedded ? data._embedded.events : [];

  if (!events || events.length === 0) {
    eventsContent.innerHTML = "<p>No events found for this selection.</p>";
    return;
  }

  events.forEach(event => {
    const card = document.createElement("div");
    card.className = "event-card";
    
    const imageUrl = event.images && event.images.length > 0 ? event.images[0].url : 'https://via.placeholder.com/400x200';
    const category = event.classifications && event.classifications.length > 0 ? event.classifications[0].segment.name : 'Event';
    const date = event.dates.start.localDate;
    const location = event._embedded && event._embedded.venues ? event._embedded.venues[0].city.name : 'Unknown Location';

    card.innerHTML = `
      <div class="event-card-image">
        <img src="${imageUrl}" alt="${event.name}">
        <span class="event-card-category">${category}</span>
        <button class="event-card-save save-btn" data-type="event"><i class="fa-regular fa-heart"></i></button>
      </div>
      <div class="event-card-body">
        <h3>${event.name}</h3>
        <div class="event-card-info">
           <div><i class="fa-regular fa-calendar"></i> ${date}</div>
           <div><i class="fa-solid fa-location-dot"></i> ${location}</div>
        </div>
        <div class="event-card-footer">
           <button class="btn-event save-btn-main"><i class="fa-regular fa-heart"></i> Save</button>
           <a href="${event.url}" target="_blank" class="btn-buy-ticket"><i class="fa-solid fa-ticket"></i> Tickets</a>
        </div>
      </div>
    `;

    const itemData = {
      id: event.id || `${event.name}-${date}`,
      type: 'event',
      title: event.name,
      date: date,
      image: imageUrl,
      location: location
    };

    const saveButtons = card.querySelectorAll(".save-btn, .save-btn-main");
    saveButtons.forEach(btn => {
        btn.onclick = () => saveItem(itemData);
    });

    eventsContent.appendChild(card);
  });
}

function renderLongWeekends(data) {
   if (!lwContent) return;
   lwContent.innerHTML = "";

   if (!data || data.length === 0) {
     lwContent.innerHTML = "<p>No long weekends found.</p>";
     return;
   }

   data.forEach((lw, index) => {
     const card = document.createElement("div");
     card.className = "lw-card";
     
     card.innerHTML = `
        <div class="lw-card-header">
          <span class="lw-badge"><i class="fa-solid fa-calendar-days"></i> ${lw.dayCount} Days</span>
          <button class="holiday-action-btn save-btn"><i class="fa-regular fa-heart"></i></button>
        </div>
        <h3>Long Weekend #${index + 1}</h3>
        <div class="lw-dates"><i class="fa-regular fa-calendar"></i> ${lw.startDate} - ${lw.endDate}</div>
        <div class="lw-info-box ${lw.needBridgeDay ? 'warning' : 'success'}">
          ${lw.needBridgeDay ? '<i class="fa-solid fa-info-circle"></i> Requires bridge day' : '<i class="fa-solid fa-check-circle"></i> No extra days needed!'}
        </div>
     `;
     
     const saveBtn = card.querySelector(".save-btn");
     saveBtn.onclick = () => saveItem({
        id: `lw-${index}-${lw.startDate}`,
        type: 'longweekend',
        title: `Long Weekend (${lw.dayCount} Days)`,
        date: `${lw.startDate} - ${lw.endDate}`,
        subtitle: lw.needBridgeDay ? "Requires bridge day" : "No extra days needed"
     });

     lwContent.appendChild(card);
   });
}

function initMyPlans() {
    updatePlansBadge();
    
    const clearAllBtn = document.getElementById("clear-all-plans-btn");
    if (clearAllBtn) {
        clearAllBtn.addEventListener("click", () => {
             if (confirm("Are you sure you want to clear all saved plans?")) {
                 saveLocalStorage.clearAllPlans();
                 renderMyPlans();
                 updatePlansBadge();
                 showToast("All plans cleared", "success");
             }
        });
    }
}

function saveItem(item) {
    const success = saveLocalStorage.addPlan(item);
    if (success) {
        showToast("Saved to My Plans!", "success");
        updatePlansBadge();
    } else {
        showToast("Already in My Plans", "info");
    }
}

function renderMyPlans() {
    if (!myPlansContent) return;
    const plans = saveLocalStorage.getPlans();
    
    myPlansContent.innerHTML = "";
    
    if (plans.length === 0) {
        myPlansContent.innerHTML = `
            <div class="empty-state" style="grid-column: 1 / -1;">
              <div class="empty-icon"><i class="fa-solid fa-heart-crack"></i></div>
              <h3>No Saved Plans Yet</h3>
              <p>Start exploring and save holidays, events, or long weekends you like!</p>
            </div>`;
        return;
    }

    plans.forEach(plan => {
        const card = document.createElement("div");
        card.className = "holiday-card"; 
        
        let icon = "fa-calendar";
        if (plan.type === 'event') icon = "fa-ticket";
        if (plan.type === 'longweekend') icon = "fa-umbrella-beach";

        card.innerHTML = `
           <div class="holiday-card-header">
             <div class="holiday-date-box" style="width: auto; padding: 0 10px; border-radius: 4px;">
               <i class="fa-solid ${icon}"></i>
             </div>
             <button class="holiday-action-btn remove-btn"><i class="fa-solid fa-trash"></i></button>
           </div>
           <h3>${plan.title}</h3>
           <p class="holiday-name">${plan.date}</p>
           ${plan.subtitle ? `<p class="holiday-name" style="font-size: 0.8rem; color: #666;">${plan.subtitle}</p>` : ''}
           <div class="holiday-card-footer">
             <span class="holiday-type-badge">${plan.type.toUpperCase()}</span>
           </div>
        `;

        const removeBtn = card.querySelector(".remove-btn");
        removeBtn.addEventListener("click", () => {
            saveLocalStorage.removePlan(plan.id);
            renderMyPlans(); 
            updatePlansBadge();
            showToast("Plan removed.", "info");
        });

        myPlansContent.appendChild(card);
    });
}

function updatePlansBadge() {
    const plans = saveLocalStorage.getPlans();
    if (plansCountBadge) {
        plansCountBadge.textContent = plans.length;
        if (plans.length > 0) {
            plansCountBadge.classList.remove("d-none");
        } else {
            plansCountBadge.classList.add("d-none");
        }
    }
}

function showLoading(show) {
  if (loadingOverlay) {
    if (show) loadingOverlay.classList.remove("d-none");
    else loadingOverlay.classList.add("d-none");
  }
}

function showToast(message, type = "info") {
    const toastContainer = document.getElementById("toast-container");
    if (toastContainer) {
        const toast = document.createElement("div");
        toast.className = `toast toast-${type}`;
        toast.textContent = message;
        toast.style.padding = "10px 20px";
        toast.style.margin = "10px";
        toast.style.background = type === "error" ? "#ff4d4f" : "#52c41a";
        toast.style.color = "white";
        toast.style.borderRadius = "4px";
        toast.style.boxShadow = "0 2px 8px rgba(0,0,0,0.15)";
        
        toastContainer.appendChild(toast);
        setTimeout(() => {
            toast.remove();
        }, 3000);
    } else {
        alert(message);
    }
}

function renderSunTimes(data, cityName) {
    const sunContent = document.getElementById("sun-times-content");
    if (!sunContent || !data || !data.results) return;

    // Update the header text with the city name
    const headerText = document.getElementById('sun-times-header-text');
    if (headerText && cityName) {
        headerText.textContent = `Plan your activities around golden hour in ${cityName} - perfect for photographers`;
    }

    const res = data.results;
    const dayLengthSec = res.day_length; 
    const dayLengthHrs = Math.floor(dayLengthSec / 3600);
    const dayLengthMins = Math.floor((dayLengthSec % 3600) / 60);

    const totalDaySecs = 24 * 3600;
    const percentDay = (dayLengthSec / totalDaySecs) * 100;

    sunContent.innerHTML = `
        <div class="sun-main-card">
              <div class="sun-main-header">
                <div class="sun-location">
                  <h2><i class="fa-solid fa-location-dot"></i> ${cityName}</h2>
                  <p>Sun times for your selected location</p>
                </div>
                <div class="sun-date-display">
                  <div class="date">${new Date().toLocaleDateString()}</div>
                  <div class="day">${new Date().toLocaleDateString('en-US', {weekday: 'long'})}</div>
                </div>
              </div>

              <div class="sun-times-grid">
                <div class="sun-time-card dawn">
                  <div class="icon"><i class="fa-solid fa-moon"></i></div>
                  <div class="label">Dawn</div>
                  <div class="time">${res.civil_twilight_begin}</div>
                  <div class="sub-label">Civil Twilight</div>
                </div>
                <div class="sun-time-card sunrise">
                  <div class="icon"><i class="fa-solid fa-sun"></i></div>
                  <div class="label">Sunrise</div>
                  <div class="time">${res.sunrise}</div>
                  <div class="sub-label">Golden Hour Start</div>
                </div>
                <div class="sun-time-card noon">
                  <div class="icon"><i class="fa-solid fa-sun"></i></div>
                  <div class="label">Solar Noon</div>
                  <div class="time">${res.solar_noon}</div>
                  <div class="sub-label">Sun at Highest</div>
                </div>
                <div class="sun-time-card sunset">
                  <div class="icon"><i class="fa-solid fa-sun"></i></div>
                  <div class="label">Sunset</div>
                  <div class="time">${res.sunset}</div>
                  <div class="sub-label">Golden Hour End</div>
                </div>
                <div class="sun-time-card dusk">
                  <div class="icon"><i class="fa-solid fa-moon"></i></div>
                  <div class="label">Dusk</div>
                  <div class="time">${res.civil_twilight_end}</div>
                  <div class="sub-label">Civil Twilight</div>
                </div>
                <div class="sun-time-card daylight">
                  <div class="icon"><i class="fa-solid fa-hourglass-half"></i></div>
                  <div class="label">Day Length</div>
                  <div class="time">${dayLengthHrs}h ${dayLengthMins}m</div>
                  <div class="sub-label">Total Daylight</div>
                </div>
              </div>
            </div>

            <div class="day-length-card">
              <h3><i class="fa-solid fa-chart-pie"></i> Daylight Distribution</h3>
              <div class="day-progress">
                <div class="day-progress-bar">
                  <div class="day-progress-fill" style="width: ${percentDay}%"></div>
                </div>
              </div>
              <div class="day-length-stats">
                <div class="day-stat">
                  <div class="value">${dayLengthHrs}h ${dayLengthMins}m</div>
                  <div class="label">Daylight</div>
                </div>
                <div class="day-stat">
                  <div class="value">${percentDay.toFixed(1)}%</div>
                  <div class="label">of 24 Hours</div>
                </div>
                <div class="day-stat">
                  <div class="value">${(24-dayLengthHrs).toFixed(0)}h</div>
                  <div class="label">Darkness</div>
                </div>
              </div>
            </div>
    `;
}

function initCurrency() {
    const convertBtn = document.getElementById("convert-btn");
    const swapBtn = document.getElementById("swap-currencies-btn");
    const fromSelect = document.getElementById("currency-from");
    const toSelect = document.getElementById("currency-to");
    const amountInput = document.getElementById("currency-amount");
    const resultDiv = document.getElementById("currency-result");

    if (swapBtn) {
        swapBtn.addEventListener("click", () => {
            const temp = fromSelect.value;
            fromSelect.value = toSelect.value;
            toSelect.value = temp;
        });
    }

    if (convertBtn) {
        convertBtn.addEventListener("click", async () => {
             const from = fromSelect.value;
             const to = toSelect.value;
             const amount = amountInput.value;

             if (!amount || amount <= 0) {
                 showToast("Please enter a valid amount", "error");
                 return;
             }

             showLoading(true);
             try {
                 const data = await API.fetchCurrency(from);
                 if (data && data.conversion_rates && data.conversion_rates[to]) {
                     const rate = data.conversion_rates[to];
                     const result = (amount * rate).toFixed(2);
                     
                     if (resultDiv) {
                         resultDiv.innerHTML = `
                            <div class="conversion-display">
                                <div class="conversion-from">
                                  <span class="amount">${parseFloat(amount).toFixed(2)}</span>
                                  <span class="currency-code">${from}</span>
                                </div>
                                <div class="conversion-equals"><i class="fa-solid fa-equals"></i></div>
                                <div class="conversion-to">
                                  <span class="amount">${result}</span>
                                  <span class="currency-code">${to}</span>
                                </div>
                              </div>
                              <div class="exchange-rate-info">
                                <p>1 ${from} = ${rate} ${to}</p>
                                <small>Last updated: ${new Date(data.time_last_update_utc).toLocaleDateString()}</small>
                              </div>
                         `;
                     }
                 } else {
                     showToast("Currency conversion failed or rate not found.", "error");
                 }
             } catch(e) {
                 console.error(e);
                 showToast("Currency API Error", "error");
             } finally {
                 showLoading(false);
             }
        });
    }
}

function updateDateTime() {
    const datetimeElement = document.getElementById('current-datetime');
    if (!datetimeElement) return;

    function update() {
        const now = new Date();
        const options = { 
            weekday: 'short', 
            month: 'short', 
            day: 'numeric', 
            hour: 'numeric', 
            minute: '2-digit',
            hour12: true 
        };
        datetimeElement.textContent = now.toLocaleString('en-US', options);
    }

    update();
    setInterval(update, 1000);
}




