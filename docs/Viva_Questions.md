# Eco Commute Tracker - Viva Preparation

This document contains 20 core Viva Questions specifically covering the architecture, code, and theoretical concepts of the Eco Commute Tracker web application.

## Core Fundamentals & Architecture
**Q1: What is the primary architecture of this web application?**
A: It is a Client-Server architecture utilizing a RESTful JSON API. The frontend is built with purely vanilla web technologies (HTML, CSS, JS), while the backend is powered by Node.js, Express, and SQLite.

**Q2: Why did you choose Node.js over PHP or Python?**
A: Node.js allows for a unified Javascript ecosystem. We use JS on the frontend and the backend, streamlining development. Express is lightweight and highly scalable, making it easy to create RESTful APIs rapidly.

**Q3: What database is used and why?**
A: We used SQLite. It is a C-language library that implements a small, fast, self-contained, high-reliability SQL database engine. It does not require a separate server process to be running locally, making it ideal for a beginner-friendly college project that requires zero configuration.

**Q4: How does the application maintain user sessions?**
A: We use the \`express-session\` middleware. When a user logs in successfully, their user ID is securely stored in the server's memory session, and a session cookie is returned to the user's browser securely, tracking their login state.

**Q5: How are user passwords secured?**
A: We use \`bcrypt\`. Passwords are mathematically hashed along with a random "salt" before being stored in SQLite. If the database is compromised, the plaintext passwords cannot be decrypted.

## Mapping & External APIs
**Q6: What library operates the Frontend Map?**
A: Leaflet.js. It is widely used, open-source, and extremely lightweight compared to Google Maps.

**Q7: How are map tiles rendered?**
A: We use OpenStreetMap (OSM) tile servers. Leaflet acts as the interface, pulling in Z, X, Y coordinate map tiles from OSM's servers to construct the visual map.

**Q8: How is the commute distance calculated?**
A: When a user selects a Start and Destination node, we make a \`fetch\` GET request to the public OSRM (Open Source Routing Machine) API. It utilizes geographic road networks to return the actual driving distance, rather than just the mathematical straight-line (Haversine) distance.

## Sustainability & Logic Modules
**Q9: How exactly is the CO₂ emission calculated?**
A: During the POST request to save a commute, backend logic multiplies the calculated distance (in km) by a fixed Emission Factor (e.g., Car = 0.19 kg CO₂/km). These constants are defined server-side to prevent client-side tampering.

**Q10: What is the purpose of the "Survey Data" feature?**
A: To show individual versus community impact. The SurveyData simulates information exported from Google Forms, letting our Dashboard Chart.js component plot your personal transport habits against a broader peer aggregate.

**Q11: How does the Rule-Based Sustainability Engine work?**
A: The Analytics API fetches all commutes. It runs conditional \`if\` rules (e.g. \`if (mode == 'Car' && distance < 3)\`). If true, it dynamically pushes a suggestion string ("Switch to walking for short trips") into the response JSON, which the frontend renders.

## Frontend & Integration
**Q12: Why did you choose Vanilla JS and CSS over React/Angular?**
A: For this scale, Vanilla JS avoids the heavy boilerplate and build-tools (like Webpack). It keeps the application pure, lightweight, and specifically emphasizes deep understanding of the core Browser DOM APIs.

**Q13: What provides the graphing capabilities on the Dashboard?**
A: Chart.js—a Canvas-based library. It takes arrays of labels and datasets and renders responsive, animated visual graphs (A Pie chart for personal modes, Bar chart for survey stats).

**Q14: Explain Glassmorphism as used in your CSS.**
A: Glassmorphism uses CSS \`backdrop-filter: blur()\` combined with translucent background-colors (using RGBA formats). It creates a frosted-glass aesthetic over the project's gradient background.

**Q15: What prevents a user from submitting a commute without selecting Map coordinates?**
A: Front-end HTML5 validation (\`required\` fields) and CSS \`readonly\` attributes. The backend also rejects any payload with empty or undefined source/destination coordinates with a 400 Bad Request error.

## Advanced & Troubleshooting
**Q16: How would you scale this if it got 10,000 users?**
A: I would migrate the database to PostgreSQL, deploy the backend to an AWS EC2 instance, and perhaps cache the heavy analytics queries using Redis.

**Q17: What is an API Endpoint? Name one you implemented.**
A: An endpoint is a specific URL that an API uses to receive requests. Example: \`POST /api/commutes\` which expects a JSON payload to log a commute.

**Q18: How do you handle Cross-Site Scripting (XSS)?**
A: By keeping the rendering strictly to modifying \`innerText\` and DOM node creation in our JS, or utilizing secure JSON responses from the REST API rather than Server-Side HTML rendering unescaped user-input.

**Q19: Explain what \`npm install\` does.**
A: It reads the \`package.json\` file and downloads all defined dependencies (express, sqlite3, bcrypt) from the Node Package Manager registry into the \`node_modules\` folder.

**Q20: What was the biggest challenge in coding this project?**
A: (Customize as desired) Resolving the asynchronous workflow. Because database queries and OSRM API fetches use callbacks or promises, managing \`async / await\` to ensure the map renders the route only after the API returns the JSON was a major learning curve.
