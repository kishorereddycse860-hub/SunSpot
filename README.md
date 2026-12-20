<div align="center">

# ☀️ SunSpot

### Find your place in the sunshine.

An intelligent sunlight discovery and navigation platform that helps people find warmer outdoor spaces during winter.

[![Live Demo](https://img.shields.io/badge/Live_Demo-Visit_SunSpot-22c55e?style=for-the-badge&logo=vercel)](https://sun-spot-iota.vercel.app/)
[![GitHub](https://img.shields.io/badge/GitHub-Source_Code-181717?style=for-the-badge&logo=github)](https://github.com/kishorereddycse860-hub/SunSpot)

![React](https://img.shields.io/badge/React-20232A?style=flat-square&logo=react)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=flat-square&logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-646CFF?style=flat-square&logo=vite&logoColor=white)
![AWS Cedar](https://img.shields.io/badge/AWS_Cedar-FF9900?style=flat-square&logoColor=white)
![WebAssembly](https://img.shields.io/badge/WebAssembly-654FF0?style=flat-square&logo=webassembly&logoColor=white)
![MapLibre](https://img.shields.io/badge/MapLibre_GL-396CB2?style=flat-square)
![Three.js](https://img.shields.io/badge/Three.js-000000?style=flat-square&logo=threedotjs)

**Built for Winter Hacks 2026**

WeMakeDevs × AWS Builder Center

</div>

---

## 📖 About SunSpot

Finding a sunny place during winter sounds simple until surrounding buildings block the sunlight.

SunSpot helps users discover nearby locations with predicted sunlight exposure through interactive 3D maps, solar position calculations, building shadow simulation and location-based navigation.

Users can explore how sunlight changes throughout the day, compare nearby locations and select a suitable spot to spend time outdoors.

🌐 **Live Application:** https://sun-spot-iota.vercel.app/

---

## ❄️ The Problem

During winter, people often struggle to find outdoor spaces that receive direct sunlight.

Some common challenges include:

- Buildings blocking sunlight throughout the day.
- Difficulty identifying sunny outdoor seating areas.
- Uncertainty about how long sunlight will remain.
- Limited information about sunlight exposure on conventional maps.
- Difficulty finding suitable places for outdoor winter activities.

Students, office workers, pedestrians and elderly people can all benefit from better information about nearby sunny spaces.

---

## 💡 Our Solution

SunSpot combines geographical data, solar calculations and interactive visualization to help users answer four practical questions.

- Where can I find sunlight nearby?
- How much sunlight is predicted at that location?
- How long will sunlight remain?
- Can I navigate towards that location?

The application estimates sunlight exposure using available building geometry, estimated building heights and the calculated position of the sun.

---

## 🚀 Key Features

### 🌍 Interactive 3D Maps

- Real-world geographical maps.
- Three-dimensional building visualization.
- Interactive zoom, rotation and camera controls.
- Current location detection.
- Location search.
- Day and night visualization.

### ☀️ Intelligent Sunlight Prediction

- Solar altitude calculation.
- Solar azimuth calculation.
- Dynamic building shadow simulation.
- Predicted sunlight exposure over a 60-minute window.
- Estimated remaining sunlight duration.
- Location-specific sunlight analysis.

### 🎨 Colour-Coded Sunlight Markers

SunSpot uses colour-coded markers to communicate predicted sunlight exposure.

| Colour | Classification | Predicted Exposure |
|---|---|---|
| 🟢 Green | Excellent | 80–100% |
| 🟡 Yellow | Moderate | 60–79% |
| 🟠 Orange | Limited | 30–59% |
| 🔴 Red | Low | 0–29% |
| ⚪ White | Insufficient data | Unknown |

Circular markers represent mapped pedestrian-path samples.

Square markers represent sunlight analysis points where pedestrian access has not been verified.

### 🕒 Time Travel Simulation

Users can explore sunlight conditions at different times of the day.

- Interactive 24-hour timeline.
- Custom date selection.
- Automatic sunlight simulation.
- Dynamic shadow movement.
- Return to the current time.
- Daytime and nighttime transitions.

### 🧍 Animated 3D Human Avatar

- Interactive human avatar.
- Standing and walking animations.
- Keyboard-controlled movement.
- Demo mode.
- Live GPS mode.
- User location tracking.
- Find Me functionality.

### 🧭 Smart Navigation

- Destination selection.
- Distance calculation.
- Estimated walking time.
- Estimated arrival time.
- Journey progress indicator.
- Animated navigation.
- Pause and resume controls.
- Destination arrival detection.

Demo navigation provides a virtual straight-line simulation. Live navigation requires suitable GPS accuracy and connected mapped pedestrian paths.

### 🛡️ AWS Cedar Authorization

SunSpot integrates AWS Cedar, an open-source authorization policy engine, to evaluate navigation permissions.

The application evaluates GPS accuracy, navigation mode, pedestrian access and time conditions before allowing navigation.

### 📍 Destination Experience

Once users reach their selected destination, they can view:

- Estimated sunlight remaining.
- Time spent at the location.
- Predicted sunlight exposure.
- Arrival time.
- Distance from the selected spot.
- Options to discover another sunny location.

### ⭐ User Feedback

- Star-based feedback.
- Session duration tracking.
- Feedback submission confirmation.
- Local feedback storage.
- Separate demonstration session feedback.

### 👤 Personal Dashboard

- Guest access.
- Saved sunlight locations.
- Recent location history.
- User profile interface.
- Feedback history stored on the device.

---

## ☁️ AWS Integration

### AWS Cedar Policy Engine

SunSpot uses **AWS Cedar** through its WebAssembly implementation to evaluate navigation authorization policies directly inside the browser.

The policy engine separates navigation permission rules from the application's interface and route calculations.

### Why Cedar?

Navigation decisions depend on multiple conditions. Cedar allows these conditions to be expressed as explicit and independently testable authorization policies.

### Implemented Authorization Rules

| Navigation Condition | Policy Decision |
|---|---|
| Demo navigation | ✅ Allow |
| GPS enabled with valid conditions | ✅ Allow |
| GPS accuracy worse than 25 metres | ❌ Deny |
| Unverified pedestrian access | ❌ Deny |
| Simulated time during live navigation | ❌ Deny |
| Disabled GPS during live navigation | ❌ Deny |

### Example Cedar Policy

```cedar
permit(
  principal,
  action == Action::"navigate",
  resource
)
when {
  context.mode == "gps" &&
  context.gpsEnabled &&
  context.accuracyValid &&
  context.gpsAccuracy <= 25 &&
  context.pedestrianAccess &&
  context.currentTime
};
```

### Policy Testing

The application includes six automated policy checks, accessible through the Cedar Ready panel.

All six checks passed during demonstration testing.

### AWS Technologies Used

- AWS Cedar Policy Language
- Cedar WebAssembly
- @cedar-policy/cedar-wasm

Cedar runs locally within the browser. The current implementation does not require AWS cloud credentials or a paid AWS account.

The website is hosted on Vercel. Browser-side policy evaluation controls application behaviour and is not a substitute for server-side authorization.

---

## 🏗️ System Architecture

```mermaid
flowchart TD
    A[User] --> B[SunSpot Web Application]
    B --> C[Location Selection]
    C --> D[Interactive 3D Map]
    D --> E[Solar Position Engine]
    D --> F[Building and Map Data]
    E --> G[Shadow Simulation]
    F --> G
    G --> H[Sunlight Prediction]
    H --> I[Colour-Coded Locations]
    I --> J[Destination Selection]
    J --> K[AWS Cedar Policy Engine]
    K -->|Allowed| L[Navigation Engine]
    K -->|Denied| M[Permission Message]
    L --> N[Animated Avatar]
    N --> O[Destination Arrival]
    O --> P[User Feedback]
    P --> Q[Browser Local Storage]
```

---

## 🧠 How Sunlight Prediction Works

### 1. Location Detection

The application obtains geographical coordinates through browser geolocation, location search or a predefined demonstration location.

### 2. Solar Position Calculation

SunCalc determines the sun's position using the selected location, date and time.

The main parameters are:

- Solar altitude
- Solar azimuth

### 3. Building Data Collection

MapLibre GL and OpenFreeMap provide geographical data and available building geometry.

Where building height information is unavailable, estimated values may be used.

### 4. Shadow Calculation

Building shadows are estimated using solar elevation and building height.

The basic mathematical relationship is:

```text
Shadow Length = Building Height / tan(Solar Altitude)
```

The shadow direction is calculated using the sun's azimuth.

### 5. Sunlight Exposure Estimation

Candidate locations are evaluated over a prediction window to estimate how much direct sunlight they may receive.

### 6. Location Visualization

The predicted exposure is represented using colour-coded markers on the interactive map.

### 7. Navigation Authorization

AWS Cedar evaluates whether the requested navigation mode satisfies the application's policies.

If the request is authorized, the application performs additional route validation before starting navigation.

---

## 🛠️ Technology Stack

| Category | Technology |
|---|---|
| Frontend | React |
| Programming Language | TypeScript |
| Build Tool | Vite |
| Styling | CSS |
| Interactive Maps | MapLibre GL JS |
| Map Data | OpenFreeMap and OpenStreetMap |
| 3D Visualization | Three.js |
| Solar Calculations | SunCalc |
| Geospatial Processing | Turf.js |
| Authorization | AWS Cedar |
| Policy Execution | WebAssembly |
| Location Detection | Browser Geolocation API |
| Location Search | Open-Meteo Geocoding API |
| Icons | Lucide React |
| Storage | Browser Local Storage |
| Development Environment | StackBlitz |
| Version Control | GitHub |
| Deployment | Vercel |

---

## 📂 Project Structure

```text
SunSpot/
├── public/
│   └── cedar_wasm_bg.wasm
│
├── src/
│   ├── assets/
│   ├── App.tsx
│   ├── App.css
│   ├── Arrival.tsx
│   ├── Avatar.tsx
│   ├── AvatarControls.tsx
│   ├── cedarPolicy.ts
│   ├── CedarStatus.tsx
│   ├── Feedback.tsx
│   ├── index.css
│   ├── LocationSelection.tsx
│   ├── Login.tsx
│   ├── main.tsx
│   ├── MapToolbar.tsx
│   ├── MapToolbar.css
│   ├── Navigation.tsx
│   ├── navigationEngine.ts
│   ├── Profile.tsx
│   ├── SpotDetails.tsx
│   ├── SunControls.tsx
│   ├── sunEngine.ts
│   ├── sunlightFinder.ts
│   ├── SunlightSpots.tsx
│   └── SunMap.tsx
│
├── index.html
├── package.json
├── package-lock.json
├── tsconfig.json
├── vite.config.ts
└── README.md
```

---

## 🎮 How to Use SunSpot

### Try the Live Demo

1. Visit [SunSpot](https://sun-spot-iota.vercel.app/).
2. Select **Continue as Guest**.
3. Choose **Explore Demo**.
4. Explore the interactive 3D map of Rajkot.
5. Open the Time panel and adjust the sunlight simulation.
6. Select a coloured sunlight marker.
7. Review the predicted sunlight and estimated walking time.
8. Start demo navigation.
9. Watch the avatar move towards the destination.
10. Complete the session and submit feedback.

### Explore AWS Cedar

1. Open the main map.
2. Locate the **Cedar Ready** button.
3. Open the authorization panel.
4. Review the six navigation policy tests.
5. Start navigation to observe an actual policy decision.

### Keyboard Controls

| Key | Action |
|---|---|
| W | Move forward |
| A | Move left |
| S | Move backward |
| D | Move right |
| Arrow Keys | Move avatar |
| Shift | Run |

Keyboard controls are available in Demo Mode.

---

## 💻 Installation and Development

The project can be developed using StackBlitz or a compatible local Node.js environment.

### Prerequisites

- Node.js 22.12+ or a compatible newer LTS release
- npm
- A modern browser supporting WebGL 2 and WebAssembly
- Internet access for map data

### Clone the Repository

```bash
git clone https://github.com/kishorereddycse860-hub/SunSpot.git
```

```bash
cd SunSpot
```

### Install Dependencies

```bash
npm ci
```

### Prepare AWS Cedar WebAssembly

```bash
node -e "const fs=require('fs');fs.mkdirSync('public',{recursive:true});fs.copyFileSync('node_modules/@cedar-policy/cedar-wasm/web/cedar_wasm_bg.wasm','public/cedar_wasm_bg.wasm')"
```

### Start the Development Server

```bash
npm run dev
```

### Build for Production

```bash
npx vite build
```

### Preview the Production Build

```bash
npm run preview
```

---

## 🌍 Real-World Use Cases

### University Campuses

Students can identify sunny outdoor spaces during winter breaks between lectures.

### Public Parks

Visitors can explore areas predicted to receive more sunlight throughout the day.

### Urban Environments

Pedestrians can compare sunlight exposure around buildings and public spaces.

### Office Campuses

Employees can discover warmer outdoor areas for short breaks.

### Outdoor Activities

Users can plan outdoor activities according to estimated sunlight availability.

---

## 🔐 Privacy and Responsible Design

- Guest access requires no password.
- GPS access requires browser permission.
- Demo mode allows exploration without sharing a live location.
- Feedback and saved locations are stored locally on the device.
- Cedar evaluates navigation policies within the browser.
- Live navigation includes GPS accuracy and pedestrian-access checks.
- External map and location-search services receive requests needed to provide their data.

---

## ⚠️ Current Limitations

SunSpot is a hackathon prototype with the following limitations:

- Sunlight predictions depend on available building geometry and height data.
- Cloud cover, fog, trees and temporary obstacles are not fully modelled.
- Sunlight percentages are estimates rather than physical sensor measurements.
- Demo navigation may cross obstacles because it uses virtual straight-line movement.
- Live walking navigation depends on available pedestrian-path data and GPS accuracy.
- WebGL 2 support is required for 3D map rendering.
- Feedback is stored on the current device.
- Account authentication is currently in preview mode. Guest access is available.
- Application navigation should not be treated as a guarantee of pedestrian safety.

---

## 🔮 Future Enhancements

- [ ] Real-time weather and cloud-cover integration
- [ ] AI-assisted sunlight recommendations
- [ ] More accurate pedestrian routing
- [ ] Tree and vegetation shadow modelling
- [ ] Community-verified sunlight locations
- [ ] Amazon Cognito authentication
- [ ] Amazon DynamoDB cloud storage
- [ ] AWS Lambda backend services
- [ ] Multilingual support
- [ ] Mobile application development
- [ ] Accessible routes for elderly users and wheelchair users
- [ ] WebGL compatibility fallback

---

## 🏆 Hackathon Information

| Details | Information |
|---|---|
| Project Name | SunSpot |
| Event | Winter Hacks 2026 |
| Programme | Bharat Builds Tour |
| Organiser | WeMakeDevs |
| Collaboration | AWS Builder Center |
| Theme | Winter and Festive Season |
| AWS Technology | Cedar |
| Development | December 2026 |
| Deployment | Vercel |

---

## 🤖 AI-Assisted Development

ChatGPT was used during development for:

- Project ideation and feature planning
- Application architecture
- Code generation and refinement
- User interface development
- Debugging and troubleshooting
- AWS Cedar policy integration
- Deployment guidance
- Technical documentation

The application was assembled, configured and tested through iterative development in StackBlitz, with the final project published through GitHub and Vercel.

---

## 👨‍💻 Developer

**Gayam Venkata Durya Siva Siva Kishore Reddy**

B.Tech Computer Science and Engineering  
Artificial Intelligence, Machine Learning and Data Science  
Marwadi University, Rajkot, Gujarat, India

- [GitHub Profile](https://github.com/kishorereddycse860-hub)
- [Project Repository](https://github.com/kishorereddycse860-hub/SunSpot)
- [Live Website](https://sun-spot-iota.vercel.app/)

---

## 🙏 Acknowledgements

SunSpot uses the following open-source technologies and public data services.

- [AWS Cedar](https://www.cedarpolicy.com/)
- [Cedar Policy GitHub](https://github.com/cedar-policy)
- [React](https://react.dev/)
- [TypeScript](https://www.typescriptlang.org/)
- [Vite](https://vite.dev/)
- [MapLibre](https://maplibre.org/)
- [OpenFreeMap](https://openfreemap.org/)
- [OpenStreetMap Contributors](https://www.openstreetmap.org/copyright)
- [Three.js](https://threejs.org/)
- [Turf.js](https://turfjs.org/)
- [SunCalc](https://github.com/mourner/suncalc)
- [Open-Meteo](https://open-meteo.com/)
- [GeoNames](https://www.geonames.org/)
- [Lucide](https://lucide.dev/)
- [StackBlitz](https://stackblitz.com/)
- [Vercel](https://vercel.com/)

Third-party libraries and data remain subject to their respective licences and attribution requirements.

---

<div align="center">

## ☀️ SunSpot

**Making winter warmer, one sunny spot at a time.**

Built for Winter Hacks 2026

[Visit Live Application](https://sun-spot-iota.vercel.app/) • [Explore Source Code](https://github.com/kishorereddycse860-hub/SunSpot)

</div>
