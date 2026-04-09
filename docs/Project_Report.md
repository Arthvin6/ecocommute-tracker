# Eco Commute Tracker - Comprehensive Project Report

### Project Title
Eco Commute Tracker – Powering Motion Sustainably

---

## 1. Abstract
The "Eco Commute Tracker" is an interactive web application designed to help individuals monitor their daily commutes, automatically calculate their resulting carbon emissions, and receive tailored sustainability suggestions. The project demonstrates the impact of everyday transportation choices on the environment and aims to promote greener alternatives through automated data-driven insights. It is a beginner-friendly full-stack application leveraging Node.js, SQLite, Vanilla HTML/CSS/JS, Leaflet Maps, and Chart.js.

## 2. Problem Statement
Transportation is one of the largest contributors to global greenhouse gas emissions. Individuals often lack awareness regarding their personal carbon footprint and how minor changes in logistics—such as walking shorter distances or using public transit—can drastically curb climate change. There is an urgent need for an accessible, low-cost tool that quantifies this impact clearly for students and commuters.

## 3. Objectives
- Develop a secure web application for live user commute data entry.
- Integrate an interactive map (Leaflet + OpenStreetMap) to automatically calculate commute distances without manual input.
- Create an analytics dashboard (Chart.js) dynamically displaying total CO₂ generated and distance logged.
- Implement an AI/rule-based Sustainability Recommendation Engine to suggest greener alternatives based on user history.
- Integrate broad survey data (mocking Google Forms exports) to show collective community impact.

## 4. Methodology
The development follows a modular monolithic architecture, suitable for rapid deployment and academic review.
- **Frontend Phase**: Built using Vanilla HTML5, CSS3, and JavaScript logic without heavy frameworks. Used glassmorphism aesthetics for modern appeal.
- **Mapping Phase**: Utilized Leaflet.js rendering OpenStreetMap tiles, relying on the public OSRM (Open Source Routing Machine) API to calculate driving routes geographically instead of relying purely on straight-line Haversine math.
- **Backend Phase**: Used Node.js and Express to build a lightweight API handling endpoints for Authentication, Commutes, and Analytics.
- **Database Phase**: Adopted SQLite 3 for a zero-configuration, locally stored relational database, ideal for college deployments.
- **Analysis Phase**: Implemented organic rule-caching (distance and transport-mode analysis) within the Express route to output direct recommendations to the dashboard.

## 5. System Architecture
The application runs on a classic Client-Server Model.

**Diagram Flow:**
Users -> [Web Frontend (HTML/CSS/JS + MapBox + Chart.js)] 
   -> (RESTful API via HTTP) -> [Backend Server (Node.js/Express)]
   -> (SQL Queries) -> [SQLite Database (Users, Commutes, SurveyData)]

**Google Forms Integration:**
Google Forms -> (Google Sheets Export) -> [survey_data.csv] -> [SQLite Survey Schema] -> [Application Analytics Dashboard]

## 6. Implementation & Core Logic
### CO₂ Emission Engine
The logic uses predefined scientific constants for fuel types per passenger kilometer:
- Walking / Bicycle: 0.00 kg CO₂/km
- Metro / Train: ~0.04 kg CO₂/km
- Bus: ~0.08 kg CO₂/km
- Motorbike: ~0.11 kg CO₂/km
- Car (Petrol avg): ~0.19 kg CO₂/km

**Formula Applied**: 
\`CO₂ Emission = Calculated Route Distance (in km) × Transport Mode Emission Factor\`

### Sustainability Engine (Rule-based)
If (\`mode === 'Car'\` && \`distance < 3km\`) -> "Switch to walking/cycling for short trips."
If (\`total CO2 > 50kg\`) -> "Try remote work or schedule carpooling."

## 7. Results & Environmental Impact
The tool successfully maps real-time routes and instantaneously delivers the CO₂ footprint. Through its intuitive dashboard, users visually discern the disparity between walking 5km (0 emissions) and driving 5km (~0.95 kg emissions). By providing peer metrics (survey comparisons), the app fosters community-driven environmental consciousness.

## 8. Future Scope
- Integration with live traffic prediction APIs (e.g., Google Maps API) for exact congestion idle-emissions.
- Integration of a Gamification system with "Green Points" and Leaderboards.
- Direct OAuth 2.0 login instead of traditional Auth.

## 9. Conclusion
The Eco Commute Tracker is a fully functional, low-cost, production-ready demonstration of full-stack engineering applied to Earth's sustainability challenges. It provides actionable statistics that can effectively alter user habits towards lower-carbon transportation modes.
