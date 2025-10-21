// ==========================================
// CONFIGURATION
// ==========================================
const CONFIG = {
    apiKey: "ce6c94c23c9131dd3ff217574944c0c1",
    apiUrl: "https://api.openweathermap.org/data/2.5/weather",
    forecastUrl: "https://api.openweathermap.org/data/2.5/forecast",
    units: "metric",
    lang: "fr"
};

// ==========================================
// SÉLECTEURS DOM
// ==========================================
const DOM = {
    geolocateBtn: document.querySelector(".geolocate"),
    meteoSection: document.querySelector(".meteo"),
    loading: document.querySelector(".loading"),
    error: document.querySelector(".error"),
    errorMessage: document.querySelector(".error__message")
};

// ==========================================
// CLASSE PRINCIPALE - WEATHER APP
// ==========================================
class WeatherApp {
    constructor() {
        this.init();
    }

    init() {
        this.setupEventListeners();
    }

    setupEventListeners() {
        DOM.geolocateBtn.addEventListener("click", () => this.handleGeolocation());
    }

    // Gestion de la géolocalisation
    handleGeolocation() {
        if (!navigator.geolocation) {
            this.showError("La géolocalisation n'est pas supportée par votre navigateur.");
            return;
        }

        this.showLoading();
        this.hideError();

        navigator.geolocation.getCurrentPosition(
            (position) => this.onGeolocationSuccess(position),
            (error) => this.onGeolocationError(error)
        );
    }

    // Succès de la géolocalisation
    onGeolocationSuccess(position) {
        const { latitude, longitude } = position.coords;
        this.fetchWeatherData(latitude, longitude);
        this.fetchForecastData(latitude, longitude);
    }

    // Erreur de géolocalisation
    onGeolocationError(error) {
        this.hideLoading();
        
        const errorMessages = {
            1: "Vous avez refusé l'accès à votre position.",
            2: "Impossible de déterminer votre position.",
            3: "Le délai de géolocalisation a expiré."
        };

        this.showError(errorMessages[error.code] || "Une erreur est survenue lors de la géolocalisation.");
    }

    // Récupération des données météo actuelles
    async fetchWeatherData(lat, lon) {
        try {
            const url = `${CONFIG.apiUrl}?lat=${lat}&lon=${lon}&appid=${CONFIG.apiKey}&units=${CONFIG.units}&lang=${CONFIG.lang}`;
            
            const response = await fetch(url);
            
            if (!response.ok) {
                throw new Error(`Erreur HTTP: ${response.status}`);
            }

            const data = await response.json();
            this.displayWeatherData(data);

        } catch (error) {
            this.hideLoading();
            this.showError("Impossible de récupérer les données météo. Veuillez réessayer.");
            console.error("Erreur API:", error);
        }
    }

    // Récupération des prévisions météo
    async fetchForecastData(lat, lon) {
        try {
            const url = `${CONFIG.forecastUrl}?lat=${lat}&lon=${lon}&appid=${CONFIG.apiKey}&units=${CONFIG.units}&lang=${CONFIG.lang}`;
            
            const response = await fetch(url);
            
            if (!response.ok) {
                throw new Error(`Erreur HTTP: ${response.status}`);
            }

            const data = await response.json();
            this.displayForecastData(data);
            this.hideLoading();

        } catch (error) {
            this.hideLoading();
            console.error("Erreur API Prévisions:", error);
        }
    }

    // Affichage des données météo
    displayWeatherData(data) {
        // Extraction des données
        const {
            name: city,
            sys: { country },
            main: { temp, feels_like, humidity, pressure },
            weather: [{ main, description, icon }],
            wind: { speed },
            visibility
        } = data;

        // Création de la carte météo
        const weatherCard = this.createWeatherCard({
            city,
            country,
            temp: Math.round(temp),
            feelsLike: Math.round(feels_like),
            main,
            description,
            icon,
            humidity,
            pressure,
            windSpeed: Math.round(speed * 3.6), // Conversion m/s vers km/h
            visibility: Math.round(visibility / 1000) // Conversion mètres vers km
        });

        // Nettoyage et ajout de la nouvelle carte
        DOM.meteoSection.innerHTML = "";
        DOM.meteoSection.appendChild(weatherCard);
    }

    // Affichage des prévisions météo
    displayForecastData(data) {
        // Grouper les prévisions par jour
        const dailyForecasts = this.groupForecastsByDay(data.list);
        
        // Créer la section des prévisions
        const forecastSection = this.createForecastSection(dailyForecasts);
        DOM.meteoSection.appendChild(forecastSection);
    }

    // Grouper les prévisions par jour (prendre la prévision de midi pour chaque jour)
    groupForecastsByDay(forecastList) {
        const dailyData = {};
        
        forecastList.forEach(forecast => {
            const date = new Date(forecast.dt * 1000);
            const dateKey = date.toLocaleDateString('fr-FR');
            const hour = date.getHours();
            
            // Prendre la prévision de 12h-15h pour représenter la journée
            if (!dailyData[dateKey] || (hour >= 12 && hour <= 15)) {
                dailyData[dateKey] = forecast;
            }
        });

        // Convertir en tableau et limiter à 5 jours
        return Object.values(dailyData).slice(0, 5);
    }

    // Créer la section des prévisions
    createForecastSection(forecasts) {
        const section = document.createElement("div");
        section.className = "forecast-section";
        
        const title = document.createElement("h2");
        title.className = "forecast-section__title";
        title.textContent = "Prévisions sur 5 jours";
        
        const forecastGrid = document.createElement("div");
        forecastGrid.className = "forecast-grid";
        
        forecasts.forEach((forecast, index) => {
            const forecastCard = this.createForecastCard(forecast, index);
            forecastGrid.appendChild(forecastCard);
        });
        
        section.appendChild(title);
        section.appendChild(forecastGrid);
        
        return section;
    }

    // Créer une carte de prévision individuelle
    createForecastCard(forecast, index) {
        const date = new Date(forecast.dt * 1000);
        const dayName = index === 0 ? "Aujourd'hui" : date.toLocaleDateString('fr-FR', { weekday: 'long' });
        const dateStr = date.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });
        
        const temp = Math.round(forecast.main.temp);
        const tempMin = Math.round(forecast.main.temp_min);
        const tempMax = Math.round(forecast.main.temp_max);
        const icon = forecast.weather[0].icon;
        const description = forecast.weather[0].description;
        
        const card = document.createElement("div");
        card.className = "forecast-card";
        
        card.innerHTML = `
            <div class="forecast-card__date">
                <h3 class="forecast-card__day">${dayName}</h3>
                <p class="forecast-card__date-str">${dateStr}</p>
            </div>
            <img 
                src="https://openweathermap.org/img/wn/${icon}@2x.png" 
                alt="${description}"
                class="forecast-card__icon"
            />
            <p class="forecast-card__description">${description}</p>
            <div class="forecast-card__temps">
                <span class="forecast-card__temp-max">${tempMax}°</span>
                <span class="forecast-card__temp-min">${tempMin}°</span>
            </div>
        `;
        
        return card;
    }

    // Création de la carte météo HTML
    createWeatherCard(weather) {
        const card = document.createElement("div");
        card.className = "weather-card";
        
        card.innerHTML = `
            <div class="weather-card__header">
                <div class="weather-card__location">
                    <h2 class="weather-card__city">${weather.city}</h2>
                    <p class="weather-card__country">${weather.country}</p>
                </div>
                <img 
                    src="https://openweathermap.org/img/wn/${weather.icon}@4x.png" 
                    alt="${weather.description}"
                    class="weather-card__icon"
                />
            </div>
            
            <div class="weather-card__body">
                <div class="weather-card__temp">
                    <div class="weather-card__temp-value">${weather.temp}°C</div>
                    <p class="weather-detail__label">Ressenti ${weather.feelsLike}°C</p>
                </div>
                
                <div class="weather-card__condition">
                    <h3 class="weather-card__main">${weather.main}</h3>
                    <p class="weather-card__description">${weather.description}</p>
                </div>

                <div class="weather-card__details">
                    <div class="weather-detail">
                        <span class="weather-detail__label">Humidité</span>
                        <span class="weather-detail__value">${weather.humidity}%</span>
                    </div>
                    <div class="weather-detail">
                        <span class="weather-detail__label">Pression</span>
                        <span class="weather-detail__value">${weather.pressure} hPa</span>
                    </div>
                    <div class="weather-detail">
                        <span class="weather-detail__label">Vent</span>
                        <span class="weather-detail__value">${weather.windSpeed} km/h</span>
                    </div>
                    <div class="weather-detail">
                        <span class="weather-detail__label">Visibilité</span>
                        <span class="weather-detail__value">${weather.visibility} km</span>
                    </div>
                </div>
            </div>
        `;

        return card;
    }

    // Gestion de l'affichage du loading
    showLoading() {
        DOM.loading.classList.remove("hidden");
        DOM.meteoSection.innerHTML = "";
    }

    hideLoading() {
        DOM.loading.classList.add("hidden");
    }

    // Gestion de l'affichage des erreurs
    showError(message) {
        DOM.errorMessage.textContent = message;
        DOM.error.classList.remove("hidden");
    }

    hideError() {
        DOM.error.classList.add("hidden");
    }
}

// ==========================================
// INITIALISATION DE L'APPLICATION
// ==========================================
const app = new WeatherApp();